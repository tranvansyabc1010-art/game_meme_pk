param(
    [string]$PreviewOut = 'C:\Users\tuananh.mai\.gemini\antigravity\brain\f544e777-801c-495e-b267-b88c642dd28c\redfan_spritesheet_preview.png'
)

$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $PSScriptRoot
$RedFanDir = Join-Path $RootDir 'assets\characters\redfan'
$RawDir = Join-Path $RedFanDir 'raw'
$FramesDir = Join-Path $RedFanDir 'frames'

$Sheet1Path = Join-Path $RawDir 'sheet1.jpg'
$Sheet2Path = Join-Path $RawDir 'sheet2.jpg'
$Sheet3Path = Join-Path $RawDir 'sheet3_punch.jpg'

New-Item -ItemType Directory -Force -Path $FramesDir | Out-Null

$csharp = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

public class RedFanFrameSpec {
    public string Anim;
    public int Row;
    public int Index;
    public int Sheet;
    public int X0, Y0, X1, Y1;
    public int RowGroundY;
    public double Scale;
    public double SquashX = 1.0;
    public double SquashY = 1.0;
    public string MaskRule;
    public int AnchorMaxXOffset;
    public int ExtraOffsetX;
    public int ExtraOffsetY;
    public int Pass2MaxDist;
}

public class RedFanAnimMeta {
    public string Name;
    public string Label;
    public int Row;
    public int Count;
    public double Fps;
    public bool Loop;
    public string Hotkey;
}

public static class RedFanSlicer {
    const int CellW = 544;
    const int CellH = 340;
    const int PivotX = 160;
    const int PivotY = 290;
    const int Cols = 6;
    const int Rows = 10;

    static int Clamp(int v, int lo, int hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    static bool ShouldMaskOut(string rule, int sx, int sy) {
        if (string.IsNullOrEmpty(rule)) return false;
        // Sheet 2 R0 F2|F3 (min ink at 1071)
        if (rule == "s2_r0_f2" && sx > 1071) return true;
        if (rule == "s2_r0_f3" && sx < 1071) return true;
        // Sheet 2 R1 F1|F2 (min ink at 638)
        if (rule == "s2_r1_f1" && sx > 638) return true;
        if (rule == "s2_r1_f2" && sx < 638) return true;
        // Sheet 3 F2|F3 (min ink at 1002)
        if (rule == "s3_f2" && sx > 1002) return true;
        if (rule == "s3_f3" && sx < 1002) return true;
        // Sheet 3 F3|F4 (min ink at 1347)
        if (rule == "s3_f3" && sx > 1347) return true;
        if (rule == "s3_f4" && sx < 1347) return true;
        return false;
    }

    static void Despeckle(byte[] aArr, int w, int h, int minSize) {
        int n = w * h;
        bool[] vis = new bool[n];
        int[] dxs = { -1, 1, 0, 0 };
        int[] dys = { 0, 0, -1, 1 };
        for (int i = 0; i < n; i++) {
            if (vis[i] || aArr[i] < 40) continue;
            List<int> comp = new List<int>();
            Queue<int> pq = new Queue<int>();
            vis[i] = true; pq.Enqueue(i);
            while (pq.Count > 0) {
                int c = pq.Dequeue(); comp.Add(c);
                int cx = c % w, cy = c / w;
                for (int k = 0; k < 4; k++) {
                    int nx = cx + dxs[k], ny = cy + dys[k];
                    if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                    int ni = ny * w + nx;
                    if (!vis[ni] && aArr[ni] >= 40) { vis[ni] = true; pq.Enqueue(ni); }
                }
            }
            if (comp.Count < minSize) {
                for (int j = 0; j < comp.Count; j++) aArr[comp[j]] = 0;
            }
        }
    }

    static void ExtractAndKey(
        byte[] srcBuf, int srcW, int srcH, int srcStride,
        RedFanFrameSpec spec,
        out byte[] outBgra, out int outW, out int outH,
        out double anchorLocalX, out double anchorLocalY,
        out int darkCount
    ) {
        int pad = 2;
        int cropW = spec.X1 - spec.X0 + 1;
        int cropH = spec.Y1 - spec.Y0 + 1;
        int w = cropW + pad * 2;
        int h = cropH + pad * 2;
        int n = w * h;

        byte[] rArr = new byte[n];
        byte[] gArr = new byte[n];
        byte[] bArr = new byte[n];
        byte[] aArr = new byte[n];

        for (int i = 0; i < n; i++) {
            rArr[i] = 255; gArr[i] = 255; bArr[i] = 255; aArr[i] = 255;
        }

        for (int dy = 0; dy < cropH; dy++) {
            int sy = spec.Y0 + dy;
            if (sy < 0 || sy >= srcH) continue;
            for (int dx = 0; dx < cropW; dx++) {
                int sx = spec.X0 + dx;
                if (sx < 0 || sx >= srcW) continue;
                if (ShouldMaskOut(spec.MaskRule, sx, sy)) continue;
                int si = sy * srcStride + sx * 3;
                int di = (dy + pad) * w + (dx + pad);
                byte bv = srcBuf[si];
                byte gv = srcBuf[si + 1];
                byte rv = srcBuf[si + 2];

                // Strip Sheet 2 pale neutral gray ground-shadow ovals cleanly (preserves red cleats & white socks!)
                if (spec.Sheet == 2) {
                    int minC = Math.Min(rv, Math.Min(gv, bv));
                    int maxC = Math.Max(rv, Math.Max(gv, bv));
                    bool neutralGray = (minC >= 165 && maxC <= 238 && (maxC - minC) <= 22);
                    bool inFootShadow = (spec.Row == 8 && sy >= spec.RowGroundY - 12)
                        || (spec.Row == 9 && spec.Index == 2 && sy >= 1018)
                        || (spec.Row == 9 && spec.Index != 2 && sy >= spec.RowGroundY - 16);
                    if (neutralGray && inFootShadow) {
                        rArr[di] = 255; gArr[di] = 255; bArr[di] = 255;
                        continue;
                    }
                }
                bArr[di] = bv;
                gArr[di] = gv;
                rArr[di] = rv;
            }
        }

        // Pass 1: Exterior Pure-White Flood Fill
        bool[] pass1 = new bool[n];
        Queue<int> q = new Queue<int>(n / 2);

        for (int x = 0; x < w; x++) {
            int top = x, bot = (h - 1) * w + x;
            if (!pass1[top]) { pass1[top] = true; q.Enqueue(top); }
            if (!pass1[bot]) { pass1[bot] = true; q.Enqueue(bot); }
        }
        for (int y = 0; y < h; y++) {
            int left = y * w, right = y * w + (w - 1);
            if (!pass1[left]) { pass1[left] = true; q.Enqueue(left); }
            if (!pass1[right]) { pass1[right] = true; q.Enqueue(right); }
        }

        int[] dxs = { -1, 1, 0, 0 };
        int[] dys = { 0, 0, -1, 1 };

        while (q.Count > 0) {
            int idx = q.Dequeue();
            aArr[idx] = 0;
            int cx = idx % w, cy = idx / w;
            for (int k = 0; k < 4; k++) {
                int nx = cx + dxs[k], ny = cy + dys[k];
                if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                int ni = ny * w + nx;
                if (pass1[ni]) continue;
                int rv = rArr[ni], gv = gArr[ni], bv = bArr[ni];
                int minC = Math.Min(rv, Math.Min(gv, bv));
                int maxC = Math.Max(rv, Math.Max(gv, bv));
                if (minC >= 240 && (maxC - minC) <= 16) {
                    pass1[ni] = true;
                    q.Enqueue(ni);
                }
            }
        }

        // Pass 1b: Clear enclosed Sheet 2 leg-gap pure-white background & lower shadow pixels
        if (spec.Sheet == 2) {
            int yLegStart = (int)(h * 0.60);
            bool[] visG = new bool[n];
            for (int y = yLegStart; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int idx = y * w + x;
                    if (visG[idx] || aArr[idx] == 0) continue;
                    int rv = rArr[idx], gv = gArr[idx], bv = bArr[idx];
                    int minC = Math.Min(rv, Math.Min(gv, bv));
                    int maxC = Math.Max(rv, Math.Max(gv, bv));
                    if (!(minC >= 246 && (maxC - minC) <= 6)) continue;
                    List<int> comp = new List<int>();
                    Queue<int> pq = new Queue<int>();
                    visG[idx] = true; pq.Enqueue(idx);
                    while (pq.Count > 0) {
                        int c = pq.Dequeue(); comp.Add(c);
                        int cx = c % w, cy = c / w;
                        for (int k = 0; k < 4; k++) {
                            int nx = cx + dxs[k], ny = cy + dys[k];
                            if (nx < 0 || nx >= w || ny < yLegStart || ny >= h) continue;
                            int ni = ny * w + nx;
                            if (visG[ni] || aArr[ni] == 0) continue;
                            int nr = rArr[ni], ng = gArr[ni], nb = bArr[ni];
                            int nmin = Math.Min(nr, Math.Min(ng, nb));
                            int nmax = Math.Max(nr, Math.Max(ng, nb));
                            if (nmin >= 246 && (nmax - nmin) <= 6) { visG[ni] = true; pq.Enqueue(ni); }
                        }
                    }
                    if (comp.Count >= 320) {
                        for (int j = 0; j < comp.Count; j++) aArr[comp[j]] = 0;
                    }
                }
            }
        }

        // Pass 2: Distance-limited edge keying
        int maxDist = spec.Pass2MaxDist > 0 ? spec.Pass2MaxDist : 4;
        bool[] pass2 = new bool[n];
        int[] dist = new int[n];
        Queue<int> q2 = new Queue<int>(n / 2);
        for (int i = 0; i < n; i++) {
            if (aArr[i] == 0) { pass2[i] = true; dist[i] = 0; q2.Enqueue(i); }
        }

        while (q2.Count > 0) {
            int idx = q2.Dequeue();
            int cd = dist[idx];
            if (cd >= maxDist) continue;
            int cx = idx % w, cy = idx / w;
            for (int k = 0; k < 4; k++) {
                int nx = cx + dxs[k], ny = cy + dys[k];
                if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                int ni = ny * w + nx;
                if (pass2[ni]) continue;
                int rv = rArr[ni], gv = gArr[ni], bv = bArr[ni];
                int minC = Math.Min(rv, Math.Min(gv, bv));
                if (minC >= 182) {
                    pass2[ni] = true;
                    dist[ni] = cd + 1;
                    q2.Enqueue(ni);

                    int maxC = Math.Max(rv, Math.Max(gv, bv));
                    int sat = maxC - minC;
                    if (minC >= 244 && sat <= 12) {
                        aArr[ni] = 0;
                    } else {
                        double a = Math.Max(0.0, Math.Min(1.0, (248.0 - minC) / 66.0));
                        if (sat > 15) a = Math.Max(a, Math.Min(1.0, sat / 85.0));
                        double denom = Math.Max(a, 0.08);
                        rArr[ni] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - rv) / denom), 0, 255);
                        gArr[ni] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - gv) / denom), 0, 255);
                        bArr[ni] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - bv) / denom), 0, 255);
                        aArr[ni] = (byte)Clamp((int)Math.Round(a * 255.0), 0, 255);
                    }
                }
            }
        }

        // Pass 3: Dark-Arena anti-halo edge cleanup
        byte[] origA = (byte[])aArr.Clone();
        for (int y = 1; y < h - 1; y++) {
            for (int x = 1; x < w - 1; x++) {
                int i = y * w + x;
                if (aArr[i] == 0) continue;
                bool touchesTrans = (origA[i - 1] == 0 || origA[i + 1] == 0 || origA[i - w] == 0 || origA[i + w] == 0);
                if (!touchesTrans && aArr[i] >= 235) continue;
                int rv = rArr[i], gv = gArr[i], bv = bArr[i];
                int minC = Math.Min(rv, Math.Min(gv, bv));
                int maxC = Math.Max(rv, Math.Max(gv, bv));
                if (minC >= 182 && (maxC - minC) <= 24) {
                    double a = Math.Min(aArr[i] / 255.0, Math.Max(0.0, Math.Min(1.0, (244.0 - minC) / 66.0)));
                    double denom = Math.Max(a, 0.14);
                    rArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - rv) / denom), 0, 255);
                    gArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - gv) / denom), 0, 255);
                    bArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - bv) / denom), 0, 255);
                    aArr[i] = (byte)Clamp((int)Math.Round(a * 255.0), 0, 255);
                }
            }
        }

        Despeckle(aArr, w, h, 8);

        // Dark ink body anchor
        long bxSum = 0, bCnt = 0;
        long allXSum = 0, allCnt = 0;
        int maxAnchorX = pad + (spec.AnchorMaxXOffset > 0 ? spec.AnchorMaxXOffset : cropW);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int i = y * w + x;
                if (aArr[i] < 128) continue;
                allXSum += x; allCnt++;
                if (x <= maxAnchorX) {
                    int rv = rArr[i], gv = gArr[i], bv = bArr[i];
                    if (rv < 80 && gv < 75 && bv < 75) { bxSum += x; bCnt++; }
                }
            }
        }
        darkCount = (int)bCnt;
        if (bCnt >= 100) anchorLocalX = (double)bxSum / bCnt;
        else if (allCnt > 0) anchorLocalX = (double)allXSum / allCnt;
        else anchorLocalX = w * 0.5;
        anchorLocalY = (spec.RowGroundY - spec.Y0) + pad;

        outW = w; outH = h;
        outBgra = new byte[n * 4];
        for (int i = 0; i < n; i++) {
            outBgra[i * 4] = bArr[i];
            outBgra[i * 4 + 1] = gArr[i];
            outBgra[i * 4 + 2] = rArr[i];
            outBgra[i * 4 + 3] = aArr[i];
        }
    }

    static Bitmap ScaleCutout(byte[] bgra, int w, int h, double scaleX, double scaleY, out int newW, out int newH) {
        newW = Math.Max(1, (int)Math.Round(w * scaleX));
        newH = Math.Max(1, (int)Math.Round(h * scaleY));

        using (Bitmap src = new Bitmap(w, h, PixelFormat.Format32bppPArgb)) {
            BitmapData sd = src.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppPArgb);
            byte[] pbuf = new byte[sd.Stride * h];
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int si = (y * w + x) * 4;
                    int di = y * sd.Stride + x * 4;
                    int a = bgra[si + 3];
                    pbuf[di]     = (byte)((bgra[si]     * a + 127) / 255);
                    pbuf[di + 1] = (byte)((bgra[si + 1] * a + 127) / 255);
                    pbuf[di + 2] = (byte)((bgra[si + 2] * a + 127) / 255);
                    pbuf[di + 3] = (byte)a;
                }
            }
            Marshal.Copy(pbuf, 0, sd.Scan0, pbuf.Length);
            src.UnlockBits(sd);

            Bitmap dst = new Bitmap(newW, newH, PixelFormat.Format32bppPArgb);
            using (Graphics g = Graphics.FromImage(dst)) {
                g.Clear(Color.Transparent);
                g.CompositingMode = CompositingMode.SourceCopy;
                g.CompositingQuality = CompositingQuality.HighQuality;
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                using (ImageAttributes ia = new ImageAttributes()) {
                    ia.SetWrapMode(WrapMode.TileFlipXY);
                    g.DrawImage(src, new Rectangle(0, 0, newW, newH), 0, 0, w, h, GraphicsUnit.Pixel, ia);
                }
            }
            return dst;
        }
    }

    static Bitmap PArgbToArgb(Bitmap pBmp) {
        int w = pBmp.Width, h = pBmp.Height;
        Bitmap dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        BitmapData sd = pBmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppPArgb);
        BitmapData dd = dst.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        byte[] sbuf = new byte[sd.Stride * h];
        byte[] dbuf = new byte[dd.Stride * h];
        Marshal.Copy(sd.Scan0, sbuf, 0, sbuf.Length);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int si = y * sd.Stride + x * 4;
                int di = y * dd.Stride + x * 4;
                int a = sbuf[si + 3];
                if (a == 0) dbuf[di] = dbuf[di + 1] = dbuf[di + 2] = dbuf[di + 3] = 0;
                else if (a == 255) { dbuf[di] = sbuf[si]; dbuf[di + 1] = sbuf[si + 1]; dbuf[di + 2] = sbuf[si + 2]; dbuf[di + 3] = 255; }
                else {
                    dbuf[di]     = (byte)Clamp((sbuf[si]     * 255 + a / 2) / a, 0, 255);
                    dbuf[di + 1] = (byte)Clamp((sbuf[si + 1] * 255 + a / 2) / a, 0, 255);
                    dbuf[di + 2] = (byte)Clamp((sbuf[si + 2] * 255 + a / 2) / a, 0, 255);
                    dbuf[di + 3] = (byte)a;
                }
            }
        }
        Marshal.Copy(dbuf, 0, dd.Scan0, dbuf.Length);
        pBmp.UnlockBits(sd); dst.UnlockBits(dd);
        return dst;
    }

    static Bitmap ApplyBoldOutline(Bitmap src) {
        int pad = 2;
        int sw = src.Width, sh = src.Height;
        int w = sw + pad * 2, h = sh + pad * 2;
        Bitmap dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(dst)) {
            g.Clear(Color.Transparent);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.DrawImageUnscaled(src, pad, pad);
        }

        BitmapData dd = dst.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int stride = dd.Stride;
        byte[] buf = new byte[stride * h];
        Marshal.Copy(dd.Scan0, buf, 0, buf.Length);

        bool[] isSolid = new bool[w * h];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int o = y * stride + x * 4;
                byte b = buf[o], gr = buf[o + 1], r = buf[o + 2], a = buf[o + 3];
                if (a >= 215) {
                    int mn = Math.Min(r, Math.Min(gr, b));
                    int mx = Math.Max(r, Math.Max(gr, b));
                    bool goldSpark = (r > 215 && gr > 165 && b < 150);
                    bool paleDust = (mn >= 200 && (mx - mn) <= 38);
                    if (!goldSpark && !paleDust) {
                        isSolid[y * w + x] = true;
                    }
                }
            }
        }

        byte[] outBuf = (byte[])buf.Clone();
        const double inkR = 14.0, inkG = 16.0, inkB = 26.0;

        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int o = y * stride + x * 4;
                int sa = buf[o + 3];
                if (sa >= 200) continue;

                int minD2 = 99;
                for (int dy = -2; dy <= 2; dy++) {
                    int ny = y + dy; if (ny < 0 || ny >= h) continue;
                    for (int dx = -2; dx <= 2; dx++) {
                        int nx = x + dx; if (nx < 0 || nx >= w) continue;
                        if (isSolid[ny * w + nx]) {
                            int d2 = dx * dx + dy * dy;
                            if (d2 < minD2) minD2 = d2;
                        }
                    }
                }

                int ia = 0;
                if (minD2 <= 2) ia = 235;
                else if (minD2 <= 5) ia = 135;
                if (ia == 0) continue;

                double sA = sa / 255.0;
                double dA = ia / 255.0;
                double outA = sA + dA * (1.0 - sA);
                if (outA <= 0.0001) continue;

                double sb = buf[o], sg = buf[o + 1], sr = buf[o + 2];
                outBuf[o]     = (byte)Clamp((int)Math.Round((sb * sA + inkB * dA * (1.0 - sA)) / outA), 0, 255);
                outBuf[o + 1] = (byte)Clamp((int)Math.Round((sg * sA + inkG * dA * (1.0 - sA)) / outA), 0, 255);
                outBuf[o + 2] = (byte)Clamp((int)Math.Round((sr * sA + inkR * dA * (1.0 - sA)) / outA), 0, 255);
                outBuf[o + 3] = (byte)Clamp((int)Math.Round(outA * 255.0), 0, 255);
            }
        }

        Marshal.Copy(outBuf, 0, dd.Scan0, outBuf.Length);
        dst.UnlockBits(dd);
        return dst;
    }

    static byte[] ReadRgb24(string path, out int w, out int h, out int stride) {
        using (Bitmap orig = new Bitmap(path)) {
            w = orig.Width; h = orig.Height;
            using (Bitmap b24 = new Bitmap(w, h, PixelFormat.Format24bppRgb)) {
                using (Graphics g = Graphics.FromImage(b24)) { g.DrawImage(orig, 0, 0, w, h); }
                BitmapData data = b24.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
                stride = data.Stride;
                byte[] buf = new byte[stride * h];
                Marshal.Copy(data.Scan0, buf, 0, buf.Length);
                b24.UnlockBits(data);
                return buf;
            }
        }
    }

    static string BuildJson(List<RedFanAnimMeta> anims, List<RedFanFrameSpec> specs) {
        StringBuilder sb = new StringBuilder();
        sb.AppendLine("{");
        sb.AppendLine("  \"character\": \"redfan\",");
        sb.AppendLine("  \"displayName\": \"Fan Quỷ Đỏ\",");
        sb.AppendLine("  \"image\": \"redfan_spritesheet.png\",");
        sb.AppendLine("  \"sheetWidth\": " + (Cols * CellW) + ",");
        sb.AppendLine("  \"sheetHeight\": " + (Rows * CellH) + ",");
        sb.AppendLine("  \"cellWidth\": " + CellW + ",");
        sb.AppendLine("  \"cellHeight\": " + CellH + ",");
        sb.AppendLine("  \"columns\": " + Cols + ",");
        sb.AppendLine("  \"rows\": " + Rows + ",");
        sb.AppendLine("  \"pivot\": { \"x\": " + PivotX + ", \"y\": " + PivotY + " },");
        sb.AppendLine("  \"totalFrames\": " + specs.Count + ",");
        sb.AppendLine("  \"animations\": {");
        for (int i = 0; i < anims.Count; i++) {
            RedFanAnimMeta am = anims[i];
            sb.AppendLine("    \"" + am.Name + "\": {");
            sb.AppendLine("      \"label\": \"" + am.Label + "\",");
            sb.AppendLine("      \"row\": " + am.Row + ",");
            sb.AppendLine("      \"frameCount\": " + am.Count + ",");
            sb.AppendLine("      \"fps\": " + am.Fps.ToString(CultureInfo.InvariantCulture) + ",");
            sb.AppendLine("      \"loop\": " + (am.Loop ? "true" : "false") + ",");
            sb.AppendLine("      \"hotkey\": \"" + am.Hotkey + "\",");
            sb.AppendLine("      \"frames\": [");
            for (int f = 0; f < am.Count; f++) {
                int fx = f * CellW;
                int fy = am.Row * CellH;
                string comma = (f < am.Count - 1) ? "," : "";
                sb.AppendLine("        { \"x\": " + fx + ", \"y\": " + fy + ", \"w\": " + CellW + ", \"h\": " + CellH + ", \"pivotX\": " + PivotX + ", \"pivotY\": " + PivotY + " }" + comma);
            }
            sb.AppendLine("      ]");
            sb.AppendLine("    }" + (i < anims.Count - 1 ? "," : ""));
        }
        sb.AppendLine("  }");
        sb.Append("}");
        return sb.ToString();
    }

    static void SavePreview(Bitmap sheet, string outPath) {
        int tw = 300, th = 188;
        using (Bitmap preview = new Bitmap(Cols * tw, Rows * th, PixelFormat.Format32bppArgb))
        using (Graphics g = Graphics.FromImage(preview))
        using (Brush bg = new SolidBrush(Color.FromArgb(255, 22, 29, 44)))
        using (Pen border = new Pen(Color.FromArgb(90, 120, 150, 195), 1))
        using (Pen groundPen = new Pen(Color.FromArgb(140, 239, 68, 68), 1))
        using (Font font = new Font("Consolas", 10, FontStyle.Bold))
        using (Brush txtBrush = new SolidBrush(Color.FromArgb(230, 240, 250))) {
            g.FillRectangle(bg, 0, 0, preview.Width, preview.Height);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            for (int r = 0; r < Rows; r++) {
                for (int c = 0; c < Cols; c++) {
                    int dx = c * tw, dy = r * th;
                    g.DrawImage(sheet, new Rectangle(dx, dy, tw, th), new Rectangle(c * CellW, r * CellH, CellW, CellH), GraphicsUnit.Pixel);
                    g.DrawRectangle(border, dx, dy, tw - 1, th - 1);
                    int gy = dy + (int)(290.0 / CellH * th);
                    g.DrawLine(groundPen, dx, gy, dx + tw, gy);
                    g.DrawString("R" + r + " F" + c, font, txtBrush, dx + 5, dy + 4);
                }
            }
            preview.Save(outPath, ImageFormat.Png);
        }
    }

    public static void Run(string sheet1Path, string sheet2Path, string sheet3Path, string outDir, string framesDir, string previewOut) {
        int w1, h1, st1, w2, h2, st2, w3, h3, st3;
        byte[] buf1 = ReadRgb24(sheet1Path, out w1, out h1, out st1);
        byte[] buf2 = ReadRgb24(sheet2Path, out w2, out h2, out st2);
        byte[] buf3 = ReadRgb24(sheet3Path, out w3, out h3, out st3);
        Console.WriteLine("Loaded redfan sheet1 (" + w1 + "x" + h1 + "), sheet2 (" + w2 + "x" + h2 + "), sheet3 (" + w3 + "x" + h3 + ")");

        List<RedFanAnimMeta> anims = new List<RedFanAnimMeta> {
            new RedFanAnimMeta { Name = "idle",   Label = "Đứng (Idle)",                    Row = 0, Count = 6, Fps = 8,   Loop = true,  Hotkey = "" },
            new RedFanAnimMeta { Name = "walk",   Label = "Di chuyển (Walk)",               Row = 1, Count = 4, Fps = 10,  Loop = true,  Hotkey = "A/D" },
            new RedFanAnimMeta { Name = "jump",   Label = "Nhảy (Jump)",                    Row = 2, Count = 2, Fps = 6,   Loop = false, Hotkey = "L / LL" },
            new RedFanAnimMeta { Name = "hurt",   Label = "Bị đòn (Hurt)",                  Row = 3, Count = 2, Fps = 8,   Loop = false, Hotkey = "" },
            new RedFanAnimMeta { Name = "block",  Label = "Đỡ đòn (Block)",                 Row = 4, Count = 2, Fps = 8,   Loop = false, Hotkey = "S" },
            new RedFanAnimMeta { Name = "punch",  Label = "Đánh thường: Tát & Vô-lê",       Row = 5, Count = 6, Fps = 16,  Loop = false, Hotkey = "J" },
            new RedFanAnimMeta { Name = "skill1", Label = "Chiêu 1: Sút Đập Xà",            Row = 6, Count = 6, Fps = 12,  Loop = false, Hotkey = "K" },
            new RedFanAnimMeta { Name = "skill2", Label = "Chiêu 2: Chui Hang Độn Thổ",     Row = 7, Count = 6, Fps = 11,  Loop = false, Hotkey = "U" },
            new RedFanAnimMeta { Name = "skill3", Label = "Chiêu 3: Thẻ Đỏ VAR",            Row = 8, Count = 6, Fps = 11,  Loop = false, Hotkey = "I" },
            new RedFanAnimMeta { Name = "skill4", Label = "Chiêu 4: Phút 90+7!",            Row = 9, Count = 6, Fps = 7.0, Loop = false, Hotkey = "O" }
        };

        List<RedFanFrameSpec> specs = new List<RedFanFrameSpec> {
            // Row 0: idle (6-frame breathing bob cycling sheet1 R0 cols 0,1,2,3,2,1)
            new RedFanFrameSpec { Anim = "idle", Row = 0, Index = 0, Sheet = 1, X0 = 80,  Y0 = 28, X1 = 216, Y1 = 286, RowGroundY = 276, Scale = 0.86, SquashX = 1.000, SquashY = 1.000 },
            new RedFanFrameSpec { Anim = "idle", Row = 0, Index = 1, Sheet = 1, X0 = 326, Y0 = 28, X1 = 460, Y1 = 286, RowGroundY = 276, Scale = 0.86, SquashX = 1.018, SquashY = 0.972 },
            new RedFanFrameSpec { Anim = "idle", Row = 0, Index = 2, Sheet = 1, X0 = 570, Y0 = 28, X1 = 704, Y1 = 286, RowGroundY = 276, Scale = 0.86, SquashX = 1.032, SquashY = 0.946 },
            new RedFanFrameSpec { Anim = "idle", Row = 0, Index = 3, Sheet = 1, X0 = 812, Y0 = 28, X1 = 946, Y1 = 286, RowGroundY = 276, Scale = 0.86, SquashX = 1.022, SquashY = 0.962 },
            new RedFanFrameSpec { Anim = "idle", Row = 0, Index = 4, Sheet = 1, X0 = 570, Y0 = 28, X1 = 704, Y1 = 286, RowGroundY = 276, Scale = 0.86, SquashX = 1.010, SquashY = 0.984 },
            new RedFanFrameSpec { Anim = "idle", Row = 0, Index = 5, Sheet = 1, X0 = 326, Y0 = 28, X1 = 460, Y1 = 286, RowGroundY = 276, Scale = 0.86, SquashX = 0.994, SquashY = 1.010 },

            // Row 1: walk (sheet1 R0 cols 4..7)
            new RedFanFrameSpec { Anim = "walk", Row = 1, Index = 0, Sheet = 1, X0 = 1024, Y0 = 28, X1 = 1222, Y1 = 286, RowGroundY = 276, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "walk", Row = 1, Index = 1, Sheet = 1, X0 = 1272, Y0 = 28, X1 = 1462, Y1 = 286, RowGroundY = 276, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "walk", Row = 1, Index = 2, Sheet = 1, X0 = 1518, Y0 = 28, X1 = 1710, Y1 = 286, RowGroundY = 276, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "walk", Row = 1, Index = 3, Sheet = 1, X0 = 1756, Y0 = 28, X1 = 1952, Y1 = 286, RowGroundY = 276, Scale = 0.86 },

            // Row 2: jump (sheet1 R1 cols 0..1)
            new RedFanFrameSpec { Anim = "jump", Row = 2, Index = 0, Sheet = 1, X0 = 88,  Y0 = 294, X1 = 284, Y1 = 562, RowGroundY = 552, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "jump", Row = 2, Index = 1, Sheet = 1, X0 = 392, Y0 = 294, X1 = 626, Y1 = 562, RowGroundY = 552, Scale = 0.86 },

            // Row 3: hurt (sheet1 R1 cols 2..3)
            new RedFanFrameSpec { Anim = "hurt", Row = 3, Index = 0, Sheet = 1, X0 = 716,  Y0 = 294, X1 = 954,  Y1 = 562, RowGroundY = 552, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "hurt", Row = 3, Index = 1, Sheet = 1, X0 = 1026, Y0 = 294, X1 = 1326, Y1 = 562, RowGroundY = 552, Scale = 0.86 },

            // Row 4: block (sheet1 R1 cols 4..5)
            new RedFanFrameSpec { Anim = "block", Row = 4, Index = 0, Sheet = 1, X0 = 1410, Y0 = 294, X1 = 1584, Y1 = 562, RowGroundY = 552, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "block", Row = 4, Index = 1, Sheet = 1, X0 = 1726, Y0 = 294, X1 = 1918, Y1 = 562, RowGroundY = 552, Scale = 0.86 },

            // Row 5: punch (sheet3 R0 cols 0..5, Scale 0.50)
            new RedFanFrameSpec { Anim = "punch", Row = 5, Index = 0, Sheet = 3, X0 = 54,   Y0 = 224, X1 = 316,  Y1 = 672, RowGroundY = 660, Scale = 0.50 },
            new RedFanFrameSpec { Anim = "punch", Row = 5, Index = 1, Sheet = 3, X0 = 320,  Y0 = 224, X1 = 626,  Y1 = 672, RowGroundY = 660, Scale = 0.50 },
            new RedFanFrameSpec { Anim = "punch", Row = 5, Index = 2, Sheet = 3, X0 = 640,  Y0 = 224, X1 = 1002, Y1 = 672, RowGroundY = 660, Scale = 0.50, MaskRule = "s3_f2", AnchorMaxXOffset = 200 },
            new RedFanFrameSpec { Anim = "punch", Row = 5, Index = 3, Sheet = 3, X0 = 1002, Y0 = 224, X1 = 1347, Y1 = 672, RowGroundY = 660, Scale = 0.50, MaskRule = "s3_f3", AnchorMaxXOffset = 210 },
            new RedFanFrameSpec { Anim = "punch", Row = 5, Index = 4, Sheet = 3, X0 = 1347, Y0 = 224, X1 = 1692, Y1 = 672, RowGroundY = 660, Scale = 0.50, MaskRule = "s3_f4" },
            new RedFanFrameSpec { Anim = "punch", Row = 5, Index = 5, Sheet = 3, X0 = 1690, Y0 = 224, X1 = 1952, Y1 = 672, RowGroundY = 660, Scale = 0.50 },

            // Row 6: skill1 (Soccer Kick, sheet1 R2 cols 0..5)
            new RedFanFrameSpec { Anim = "skill1", Row = 6, Index = 0, Sheet = 1, X0 = 80,   Y0 = 576, X1 = 290,  Y1 = 836, RowGroundY = 825, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "skill1", Row = 6, Index = 1, Sheet = 1, X0 = 330,  Y0 = 576, X1 = 630,  Y1 = 836, RowGroundY = 825, Scale = 0.86, AnchorMaxXOffset = 230 },
            new RedFanFrameSpec { Anim = "skill1", Row = 6, Index = 2, Sheet = 1, X0 = 690,  Y0 = 576, X1 = 984,  Y1 = 836, RowGroundY = 825, Scale = 0.86, AnchorMaxXOffset = 210 },
            new RedFanFrameSpec { Anim = "skill1", Row = 6, Index = 3, Sheet = 1, X0 = 1056, Y0 = 576, X1 = 1272, Y1 = 836, RowGroundY = 825, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "skill1", Row = 6, Index = 4, Sheet = 1, X0 = 1378, Y0 = 576, X1 = 1604, Y1 = 836, RowGroundY = 825, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "skill1", Row = 6, Index = 5, Sheet = 1, X0 = 1748, Y0 = 576, X1 = 1882, Y1 = 836, RowGroundY = 825, Scale = 0.86 },

            // Row 7: skill2 (Cave Burrow & Pop-Up, sheet1 R3 cols 0..5)
            new RedFanFrameSpec { Anim = "skill2", Row = 7, Index = 0, Sheet = 1, X0 = 50,   Y0 = 846, X1 = 330,  Y1 = 1110, RowGroundY = 1098, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "skill2", Row = 7, Index = 1, Sheet = 1, X0 = 370,  Y0 = 846, X1 = 650,  Y1 = 1110, RowGroundY = 1098, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "skill2", Row = 7, Index = 2, Sheet = 1, X0 = 702,  Y0 = 846, X1 = 972,  Y1 = 1110, RowGroundY = 1098, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "skill2", Row = 7, Index = 3, Sheet = 1, X0 = 1028, Y0 = 846, X1 = 1300, Y1 = 1110, RowGroundY = 1098, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "skill2", Row = 7, Index = 4, Sheet = 1, X0 = 1360, Y0 = 846, X1 = 1666, Y1 = 1110, RowGroundY = 1098, Scale = 0.86 },
            new RedFanFrameSpec { Anim = "skill2", Row = 7, Index = 5, Sheet = 1, X0 = 1748, Y0 = 846, X1 = 1882, Y1 = 1110, RowGroundY = 1098, Scale = 0.86 },

            // Row 8: skill3 (VAR Red Card, sheet2 R0 cols 0..5, Scale 0.52)
            new RedFanFrameSpec { Anim = "skill3", Row = 8, Index = 0, Sheet = 2, X0 = 72,   Y0 = 18, X1 = 286,  Y1 = 540, RowGroundY = 528, Scale = 0.52 },
            new RedFanFrameSpec { Anim = "skill3", Row = 8, Index = 1, Sheet = 2, X0 = 314,  Y0 = 18, X1 = 588,  Y1 = 540, RowGroundY = 528, Scale = 0.52 },
            new RedFanFrameSpec { Anim = "skill3", Row = 8, Index = 2, Sheet = 2, X0 = 602,  Y0 = 18, X1 = 1071, Y1 = 540, RowGroundY = 528, Scale = 0.52, MaskRule = "s2_r0_f2", AnchorMaxXOffset = 225 },
            new RedFanFrameSpec { Anim = "skill3", Row = 8, Index = 3, Sheet = 2, X0 = 1071, Y0 = 18, X1 = 1372, Y1 = 540, RowGroundY = 528, Scale = 0.52, MaskRule = "s2_r0_f3", AnchorMaxXOffset = 215 },
            new RedFanFrameSpec { Anim = "skill3", Row = 8, Index = 4, Sheet = 2, X0 = 1412, Y0 = 18, X1 = 1646, Y1 = 540, RowGroundY = 528, Scale = 0.52 },
            new RedFanFrameSpec { Anim = "skill3", Row = 8, Index = 5, Sheet = 2, X0 = 1712, Y0 = 18, X1 = 1930, Y1 = 540, RowGroundY = 528, Scale = 0.52 },

            // Row 9: skill4 (90+7 Goal Rain, sheet2 R1 cols 0..5, Scale 0.52)
            new RedFanFrameSpec { Anim = "skill4", Row = 9, Index = 0, Sheet = 2, X0 = 20,   Y0 = 568, X1 = 334,  Y1 = 1082, RowGroundY = 1068, Scale = 0.52 },
            new RedFanFrameSpec { Anim = "skill4", Row = 9, Index = 1, Sheet = 2, X0 = 336,  Y0 = 568, X1 = 638,  Y1 = 1082, RowGroundY = 1068, Scale = 0.52, MaskRule = "s2_r1_f1" },
            new RedFanFrameSpec { Anim = "skill4", Row = 9, Index = 2, Sheet = 2, X0 = 638,  Y0 = 568, X1 = 1018, Y1 = 1082, RowGroundY = 1068, Scale = 0.52, MaskRule = "s2_r1_f2" },
            new RedFanFrameSpec { Anim = "skill4", Row = 9, Index = 3, Sheet = 2, X0 = 1016, Y0 = 568, X1 = 1370, Y1 = 1082, RowGroundY = 1068, Scale = 0.52 },
            new RedFanFrameSpec { Anim = "skill4", Row = 9, Index = 4, Sheet = 2, X0 = 1368, Y0 = 568, X1 = 1710, Y1 = 1082, RowGroundY = 1068, Scale = 0.52 },
            new RedFanFrameSpec { Anim = "skill4", Row = 9, Index = 5, Sheet = 2, X0 = 1722, Y0 = 568, X1 = 1940, Y1 = 1082, RowGroundY = 1068, Scale = 0.52 }
        };

        int totalClipped = 0;

        using (Bitmap master = new Bitmap(Cols * CellW, Rows * CellH, PixelFormat.Format32bppArgb)) {
            using (Graphics mg = Graphics.FromImage(master)) {
                mg.Clear(Color.Transparent);
                mg.CompositingMode = CompositingMode.SourceCopy;
            }

            foreach (RedFanFrameSpec spec in specs) {
                byte[] srcBuf = (spec.Sheet == 1) ? buf1 : ((spec.Sheet == 2) ? buf2 : buf3);
                int sw = (spec.Sheet == 1) ? w1 : ((spec.Sheet == 2) ? w2 : w3);
                int sh = (spec.Sheet == 1) ? h1 : ((spec.Sheet == 2) ? h2 : h3);
                int ss = (spec.Sheet == 1) ? st1 : ((spec.Sheet == 2) ? st2 : st3);

                byte[] bgra;
                int cw, ch, darkCnt;
                double axLocal, ayLocal;
                ExtractAndKey(srcBuf, sw, sh, ss, spec, out bgra, out cw, out ch, out axLocal, out ayLocal, out darkCnt);

                double sx = spec.Scale * (spec.SquashX > 0 ? spec.SquashX : 1.0);
                double sy = spec.Scale * (spec.SquashY > 0 ? spec.SquashY : 1.0);
                int rw, rh;
                Bitmap scaledPArgb = ScaleCutout(bgra, cw, ch, sx, sy, out rw, out rh);
                Bitmap rawArgb = PArgbToArgb(scaledPArgb);
                scaledPArgb.Dispose();
                Bitmap scaledArgb = ApplyBoldOutline(rawArgb);
                rawArgb.Dispose();
                rw = scaledArgb.Width; rh = scaledArgb.Height;

                int pasteX = (int)Math.Round(PivotX - axLocal * sx) + spec.ExtraOffsetX - 2;
                int pasteY = (int)Math.Round(PivotY - ayLocal * sy) + spec.ExtraOffsetY - 2;

                BitmapData sd = scaledArgb.LockBits(new Rectangle(0, 0, rw, rh), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                byte[] sbuf = new byte[sd.Stride * rh];
                Marshal.Copy(sd.Scan0, sbuf, 0, sbuf.Length);
                scaledArgb.UnlockBits(sd);

                int minDx = 9999, minDy = 9999, maxDx = -9999, maxDy = -9999, clipped = 0;
                for (int y = 0; y < rh; y++) {
                    for (int x = 0; x < rw; x++) {
                        if (sbuf[y * sd.Stride + x * 4 + 3] <= 15) continue;
                        int dx = pasteX + x, dy = pasteY + y;
                        if (dx < minDx) minDx = dx; if (dx > maxDx) maxDx = dx;
                        if (dy < minDy) minDy = dy; if (dy > maxDy) maxDy = dy;
                        if (dx < 0 || dx >= CellW || dy < 0 || dy >= CellH) clipped++;
                    }
                }
                totalClipped += clipped;

                using (Bitmap cell = new Bitmap(CellW, CellH, PixelFormat.Format32bppArgb)) {
                    using (Graphics cg = Graphics.FromImage(cell)) {
                        cg.Clear(Color.Transparent);
                        cg.CompositingMode = CompositingMode.SourceCopy;
                        cg.DrawImageUnscaled(scaledArgb, pasteX, pasteY);
                    }
                    string animFolder = Path.Combine(framesDir, spec.Anim);
                    Directory.CreateDirectory(animFolder);
                    string framePath = Path.Combine(animFolder, spec.Anim + "_" + spec.Index.ToString("D2", CultureInfo.InvariantCulture) + ".png");
                    cell.Save(framePath, ImageFormat.Png);

                    using (Graphics mg = Graphics.FromImage(master)) {
                        mg.CompositingMode = CompositingMode.SourceCopy;
                        mg.DrawImageUnscaled(cell, spec.Index * CellW, spec.Row * CellH);
                    }
                }
                scaledArgb.Dispose();
                Console.WriteLine(string.Format(CultureInfo.InvariantCulture,
                    "[{0,-7} F{1}] s{2} darkN={3,5} placed x={4,3}..{5,3} y={6,3}..{7,3} clip={8}",
                    spec.Anim, spec.Index, spec.Sheet, darkCnt, minDx, maxDx, minDy, maxDy, clipped));
            }

            string masterPath = Path.Combine(outDir, "redfan_spritesheet.png");
            master.Save(masterPath, ImageFormat.Png);
            Console.WriteLine("Saved master: " + masterPath + " (" + master.Width + "x" + master.Height + ")");

            string json = BuildJson(anims, specs);
            File.WriteAllText(Path.Combine(outDir, "redfan_spritesheet.json"), json, new UTF8Encoding(false));
            string jsContent = "window.CHARACTER_SHEETS = window.CHARACTER_SHEETS || {};\n"
                + "window.CHARACTER_SHEETS.redfan = " + json + ";\n"
                + "window.REDFAN_SPRITESHEET = window.CHARACTER_SHEETS.redfan;\n";
            File.WriteAllText(Path.Combine(outDir, "redfan_spritesheet.js"), jsContent, new UTF8Encoding(false));

            SavePreview(master, previewOut);
            Console.WriteLine("Preview saved: " + previewOut);
        }
        Console.WriteLine("SUMMARY: " + specs.Count + " frames, total clipped = " + totalClipped);
    }
}
'@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing
[RedFanSlicer]::Run($Sheet1Path, $Sheet2Path, $Sheet3Path, $RedFanDir, $FramesDir, $PreviewOut)
