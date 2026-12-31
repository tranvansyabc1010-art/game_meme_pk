param(
    [string]$PreviewOut = 'C:\Users\tuananh.mai\.gemini\antigravity\brain\f544e777-801c-495e-b267-b88c642dd28c\beluga_spritesheet_preview.png'
)

$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $PSScriptRoot
$BelugaDir = Join-Path $RootDir 'assets\characters\beluga'
$RawDir = Join-Path $BelugaDir 'raw'
$FramesDir = Join-Path $BelugaDir 'frames'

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

public class BelugaFrameSpec {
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

public class BelugaAnimMeta {
    public string Name;
    public string Label;
    public int Row;
    public int Count;
    public double Fps;
    public bool Loop;
    public string Hotkey;
}

public static class BelugaSlicer {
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
        // Sheet 3 F2: trim F3 tail tip on lower-right
        if (rule == "s3_f2" && sx > 1008 && sy > 500) return true;
        // Sheet 3 F3: trim F2 paw/spark on upper-left
        if (rule == "s3_f3" && sx < 1062 && sy < 502) return true;
        // Sheet 2 R1 F2: trim F3 gear on lower-right
        if (rule == "s2_r1_f2" && sx > 1010 && sy > 860) return true;
        // Sheet 2 R1 F3: trim F2 aura on upper-left
        if (rule == "s2_r1_f3" && sx < 1058 && sy < 860) return true;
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
        BelugaFrameSpec spec,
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
                bArr[di] = srcBuf[si];
                gArr[di] = srcBuf[si + 1];
                rArr[di] = srcBuf[si + 2];
            }
        }

        // Pass 1: Exterior Pure-White Flood Fill (protects Beluga's white fur & teacup!)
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

        // Pass 2: Distance-limited edge keying (protects interior white fur!)
        int maxDist = spec.Pass2MaxDist > 0 ? spec.Pass2MaxDist : 4;
        bool[] pass2 = new bool[n];
        int[] dist = new int[n];
        Queue<int> q2 = new Queue<int>(n / 2);
        for (int i = 0; i < n; i++) {
            if (pass1[i]) { pass2[i] = true; dist[i] = 0; q2.Enqueue(i); }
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
        if (bCnt >= 120) anchorLocalX = (double)bxSum / bCnt;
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

    static string BuildJson(List<BelugaAnimMeta> anims, List<BelugaFrameSpec> specs) {
        StringBuilder sb = new StringBuilder();
        sb.AppendLine("{");
        sb.AppendLine("  \"character\": \"beluga\",");
        sb.AppendLine("  \"displayName\": \"Beluga\",");
        sb.AppendLine("  \"image\": \"beluga_spritesheet.png\",");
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
            BelugaAnimMeta am = anims[i];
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

    public static void Run(string sheet1Path, string sheet2Path, string sheet3Path, string belugaDir, string framesDir, string previewOut) {
        int w1, h1, st1, w2, h2, st2, w3, h3, st3;
        byte[] buf1 = ReadRgb24(sheet1Path, out w1, out h1, out st1);
        byte[] buf2 = ReadRgb24(sheet2Path, out w2, out h2, out st2);
        byte[] buf3 = ReadRgb24(sheet3Path, out w3, out h3, out st3);
        Console.WriteLine("Loaded beluga sheet1 (" + w1 + "x" + h1 + "), sheet2 (" + w2 + "x" + h2 + "), sheet3 (" + w3 + "x" + h3 + ")");

        List<BelugaAnimMeta> anims = new List<BelugaAnimMeta> {
            new BelugaAnimMeta { Name = "idle",   Label = "Đứng (Idle)",                    Row = 0, Count = 6, Fps = 8,   Loop = true,  Hotkey = "" },
            new BelugaAnimMeta { Name = "walk",   Label = "Di chuyển (Walk)",               Row = 1, Count = 4, Fps = 10,  Loop = true,  Hotkey = "A/D" },
            new BelugaAnimMeta { Name = "jump",   Label = "Nhảy (Jump)",                    Row = 2, Count = 2, Fps = 6,   Loop = false, Hotkey = "L / LL" },
            new BelugaAnimMeta { Name = "hurt",   Label = "Bị đòn (Hurt)",                  Row = 3, Count = 2, Fps = 8,   Loop = false, Hotkey = "" },
            new BelugaAnimMeta { Name = "block",  Label = "Đỡ đòn (Block)",                 Row = 4, Count = 2, Fps = 8,   Loop = false, Hotkey = "S" },
            new BelugaAnimMeta { Name = "punch",  Label = "Đánh thường: Tát & Đá Cao",      Row = 5, Count = 6, Fps = 16,  Loop = false, Hotkey = "J" },
            new BelugaAnimMeta { Name = "skill1", Label = "Chiêu 1: Phản Đòn Lịch Sự",      Row = 6, Count = 6, Fps = 12,  Loop = false, Hotkey = "K" },
            new BelugaAnimMeta { Name = "skill2", Label = "Chiêu 2: Dịch Chuyển Sau Lưng",  Row = 7, Count = 6, Fps = 13,  Loop = false, Hotkey = "U" },
            new BelugaAnimMeta { Name = "skill3", Label = "Chiêu 3: Mời Trà Hút Nộ",        Row = 8, Count = 6, Fps = 11,  Loop = false, Hotkey = "I" },
            new BelugaAnimMeta { Name = "skill4", Label = "Chiêu 4: Dừng Thời Gian",        Row = 9, Count = 6, Fps = 7.5, Loop = false, Hotkey = "O" }
        };

        List<BelugaFrameSpec> specs = new List<BelugaFrameSpec> {
            // Row 0: idle (6-frame breathing bob cycling raw F0, F1, F2, F3, F2, F1)
            new BelugaFrameSpec { Anim = "idle", Row = 0, Index = 0, Sheet = 1, X0 = 24,  Y0 = 23, X1 = 221, Y1 = 277, RowGroundY = 273, Scale = 0.86, SquashX = 1.000, SquashY = 1.000 },
            new BelugaFrameSpec { Anim = "idle", Row = 0, Index = 1, Sheet = 1, X0 = 270, Y0 = 23, X1 = 466, Y1 = 277, RowGroundY = 273, Scale = 0.86, SquashX = 1.020, SquashY = 0.968 },
            new BelugaFrameSpec { Anim = "idle", Row = 0, Index = 2, Sheet = 1, X0 = 516, Y0 = 23, X1 = 717, Y1 = 277, RowGroundY = 273, Scale = 0.86, SquashX = 1.038, SquashY = 0.938 },
            new BelugaFrameSpec { Anim = "idle", Row = 0, Index = 3, Sheet = 1, X0 = 759, Y0 = 23, X1 = 965, Y1 = 277, RowGroundY = 273, Scale = 0.86, SquashX = 1.026, SquashY = 0.955 },
            new BelugaFrameSpec { Anim = "idle", Row = 0, Index = 4, Sheet = 1, X0 = 516, Y0 = 23, X1 = 717, Y1 = 277, RowGroundY = 273, Scale = 0.86, SquashX = 1.010, SquashY = 0.982 },
            new BelugaFrameSpec { Anim = "idle", Row = 0, Index = 5, Sheet = 1, X0 = 270, Y0 = 23, X1 = 466, Y1 = 277, RowGroundY = 273, Scale = 0.86, SquashX = 0.992, SquashY = 1.012 },

            // Row 1: walk
            new BelugaFrameSpec { Anim = "walk", Row = 1, Index = 0, Sheet = 1, X0 = 1010, Y0 = 23, X1 = 1222, Y1 = 277, RowGroundY = 273, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "walk", Row = 1, Index = 1, Sheet = 1, X0 = 1256, Y0 = 23, X1 = 1466, Y1 = 277, RowGroundY = 273, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "walk", Row = 1, Index = 2, Sheet = 1, X0 = 1509, Y0 = 23, X1 = 1714, Y1 = 277, RowGroundY = 273, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "walk", Row = 1, Index = 3, Sheet = 1, X0 = 1744, Y0 = 23, X1 = 1958, Y1 = 277, RowGroundY = 273, Scale = 0.86 },

            // Row 2: jump
            new BelugaFrameSpec { Anim = "jump", Row = 2, Index = 0, Sheet = 1, X0 = 59,  Y0 = 294, X1 = 271, Y1 = 552, RowGroundY = 548, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "jump", Row = 2, Index = 1, Sheet = 1, X0 = 389, Y0 = 294, X1 = 591, Y1 = 552, RowGroundY = 548, Scale = 0.86 },

            // Row 3: hurt
            new BelugaFrameSpec { Anim = "hurt", Row = 3, Index = 0, Sheet = 1, X0 = 711,  Y0 = 294, X1 = 942,  Y1 = 552, RowGroundY = 548, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "hurt", Row = 3, Index = 1, Sheet = 1, X0 = 1029, Y0 = 294, X1 = 1308, Y1 = 552, RowGroundY = 548, Scale = 0.86 },

            // Row 4: block
            new BelugaFrameSpec { Anim = "block", Row = 4, Index = 0, Sheet = 1, X0 = 1373, Y0 = 294, X1 = 1586, Y1 = 552, RowGroundY = 548, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "block", Row = 4, Index = 1, Sheet = 1, X0 = 1690, Y0 = 294, X1 = 1957, Y1 = 552, RowGroundY = 548, Scale = 0.86 },

            // Row 5: punch (Polite Slap + Hand-Drawn High Karate Kick on F3, sheet 3)
            new BelugaFrameSpec { Anim = "punch", Row = 5, Index = 0, Sheet = 3, X0 = 37,   Y0 = 236, X1 = 327,  Y1 = 656, RowGroundY = 651, Scale = 0.58 },
            new BelugaFrameSpec { Anim = "punch", Row = 5, Index = 1, Sheet = 3, X0 = 351,  Y0 = 236, X1 = 668,  Y1 = 656, RowGroundY = 651, Scale = 0.58, AnchorMaxXOffset = 220 },
            new BelugaFrameSpec { Anim = "punch", Row = 5, Index = 2, Sheet = 3, X0 = 668,  Y0 = 236, X1 = 1058, Y1 = 656, RowGroundY = 651, Scale = 0.58, MaskRule = "s3_f2", AnchorMaxXOffset = 230 },
            new BelugaFrameSpec { Anim = "punch", Row = 5, Index = 3, Sheet = 3, X0 = 1008, Y0 = 236, X1 = 1366, Y1 = 656, RowGroundY = 651, Scale = 0.58, MaskRule = "s3_f3", AnchorMaxXOffset = 225 },
            new BelugaFrameSpec { Anim = "punch", Row = 5, Index = 4, Sheet = 3, X0 = 1366, Y0 = 236, X1 = 1650, Y1 = 656, RowGroundY = 651, Scale = 0.58 },
            new BelugaFrameSpec { Anim = "punch", Row = 5, Index = 5, Sheet = 3, X0 = 1677, Y0 = 236, X1 = 1939, Y1 = 656, RowGroundY = 651, Scale = 0.58 },

            // Row 6: skill1 (Polite Bow Parry Counter, sheet 1)
            new BelugaFrameSpec { Anim = "skill1", Row = 6, Index = 0, Sheet = 1, X0 = 51,   Y0 = 581, X1 = 249,  Y1 = 834, RowGroundY = 830, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "skill1", Row = 6, Index = 1, Sheet = 1, X0 = 381,  Y0 = 581, X1 = 623,  Y1 = 834, RowGroundY = 830, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "skill1", Row = 6, Index = 2, Sheet = 1, X0 = 713,  Y0 = 581, X1 = 985,  Y1 = 834, RowGroundY = 830, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "skill1", Row = 6, Index = 3, Sheet = 1, X0 = 1028, Y0 = 581, X1 = 1331, Y1 = 834, RowGroundY = 830, Scale = 0.86, AnchorMaxXOffset = 210 },
            new BelugaFrameSpec { Anim = "skill1", Row = 6, Index = 4, Sheet = 1, X0 = 1384, Y0 = 581, X1 = 1595, Y1 = 834, RowGroundY = 830, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "skill1", Row = 6, Index = 5, Sheet = 1, X0 = 1712, Y0 = 581, X1 = 1913, Y1 = 834, RowGroundY = 830, Scale = 0.86 },

            // Row 7: skill2 (Teleport Behind Enemy, sheet 1)
            new BelugaFrameSpec { Anim = "skill2", Row = 7, Index = 0, Sheet = 1, X0 = 43,   Y0 = 858, X1 = 280,  Y1 = 1110, RowGroundY = 1105, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "skill2", Row = 7, Index = 1, Sheet = 1, X0 = 370,  Y0 = 858, X1 = 610,  Y1 = 1110, RowGroundY = 1105, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "skill2", Row = 7, Index = 2, Sheet = 1, X0 = 700,  Y0 = 858, X1 = 954,  Y1 = 1110, RowGroundY = 1105, Scale = 0.86, AnchorMaxXOffset = 195 },
            new BelugaFrameSpec { Anim = "skill2", Row = 7, Index = 3, Sheet = 1, X0 = 1032, Y0 = 858, X1 = 1318, Y1 = 1110, RowGroundY = 1105, Scale = 0.86, AnchorMaxXOffset = 195 },
            new BelugaFrameSpec { Anim = "skill2", Row = 7, Index = 4, Sheet = 1, X0 = 1382, Y0 = 858, X1 = 1607, Y1 = 1110, RowGroundY = 1105, Scale = 0.86 },
            new BelugaFrameSpec { Anim = "skill2", Row = 7, Index = 5, Sheet = 1, X0 = 1713, Y0 = 858, X1 = 1912, Y1 = 1110, RowGroundY = 1105, Scale = 0.86 },

            // Row 8: skill3 (Tea Time Energy Drain, sheet 2)
            new BelugaFrameSpec { Anim = "skill3", Row = 8, Index = 0, Sheet = 2, X0 = 39,   Y0 = 90, X1 = 350,  Y1 = 532, RowGroundY = 528, Scale = 0.54 },
            new BelugaFrameSpec { Anim = "skill3", Row = 8, Index = 1, Sheet = 2, X0 = 350,  Y0 = 90, X1 = 694,  Y1 = 532, RowGroundY = 528, Scale = 0.54 },
            new BelugaFrameSpec { Anim = "skill3", Row = 8, Index = 2, Sheet = 2, X0 = 694,  Y0 = 90, X1 = 996,  Y1 = 532, RowGroundY = 528, Scale = 0.54 },
            new BelugaFrameSpec { Anim = "skill3", Row = 8, Index = 3, Sheet = 2, X0 = 996,  Y0 = 90, X1 = 1309, Y1 = 532, RowGroundY = 528, Scale = 0.54 },
            new BelugaFrameSpec { Anim = "skill3", Row = 8, Index = 4, Sheet = 2, X0 = 1309, Y0 = 90, X1 = 1613, Y1 = 532, RowGroundY = 528, Scale = 0.54 },
            new BelugaFrameSpec { Anim = "skill3", Row = 8, Index = 5, Sheet = 2, X0 = 1656, Y0 = 90, X1 = 1928, Y1 = 532, RowGroundY = 528, Scale = 0.54 },

            // Row 9: skill4 (Polite Time Stop, sheet 2)
            new BelugaFrameSpec { Anim = "skill4", Row = 9, Index = 0, Sheet = 2, X0 = 39,   Y0 = 584, X1 = 339,  Y1 = 1074, RowGroundY = 1070, Scale = 0.52 },
            new BelugaFrameSpec { Anim = "skill4", Row = 9, Index = 1, Sheet = 2, X0 = 339,  Y0 = 584, X1 = 671,  Y1 = 1074, RowGroundY = 1070, Scale = 0.52 },
            new BelugaFrameSpec { Anim = "skill4", Row = 9, Index = 2, Sheet = 2, X0 = 671,  Y0 = 584, X1 = 1060, Y1 = 1074, RowGroundY = 1070, Scale = 0.52, MaskRule = "s2_r1_f2" },
            new BelugaFrameSpec { Anim = "skill4", Row = 9, Index = 3, Sheet = 2, X0 = 1005, Y0 = 584, X1 = 1325, Y1 = 1074, RowGroundY = 1070, Scale = 0.52, MaskRule = "s2_r1_f3" },
            new BelugaFrameSpec { Anim = "skill4", Row = 9, Index = 4, Sheet = 2, X0 = 1325, Y0 = 584, X1 = 1650, Y1 = 1074, RowGroundY = 1070, Scale = 0.52 },
            new BelugaFrameSpec { Anim = "skill4", Row = 9, Index = 5, Sheet = 2, X0 = 1650, Y0 = 584, X1 = 1930, Y1 = 1074, RowGroundY = 1070, Scale = 0.52 }
        };

        int totalClipped = 0;

        using (Bitmap master = new Bitmap(Cols * CellW, Rows * CellH, PixelFormat.Format32bppArgb)) {
            using (Graphics mg = Graphics.FromImage(master)) {
                mg.Clear(Color.Transparent);
                mg.CompositingMode = CompositingMode.SourceCopy;
            }

            foreach (BelugaFrameSpec spec in specs) {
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

            string masterPath = Path.Combine(belugaDir, "beluga_spritesheet.png");
            master.Save(masterPath, ImageFormat.Png);
            Console.WriteLine("Saved master: " + masterPath + " (" + master.Width + "x" + master.Height + ")");

            string json = BuildJson(anims, specs);
            File.WriteAllText(Path.Combine(belugaDir, "beluga_spritesheet.json"), json, new UTF8Encoding(false));
            string jsContent = "window.CHARACTER_SHEETS = window.CHARACTER_SHEETS || {};\n"
                + "window.CHARACTER_SHEETS.beluga = " + json + ";\n"
                + "window.BELUGA_SPRITESHEET = window.CHARACTER_SHEETS.beluga;\n";
            File.WriteAllText(Path.Combine(belugaDir, "beluga_spritesheet.js"), jsContent, new UTF8Encoding(false));

            SavePreview(master, previewOut);
            Console.WriteLine("Preview saved: " + previewOut);
        }
        Console.WriteLine("SUMMARY: " + specs.Count + " frames, total clipped = " + totalClipped);
    }
}
'@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing
[BelugaSlicer]::Run($Sheet1Path, $Sheet2Path, $Sheet3Path, $BelugaDir, $FramesDir, $PreviewOut)
