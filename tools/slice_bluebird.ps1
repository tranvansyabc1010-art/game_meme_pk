param(
    [string]$PreviewOut = 'C:\Users\tuananh.mai\.gemini\antigravity\brain\f544e777-801c-495e-b267-b88c642dd28c\bluebird_spritesheet_preview.png'
)

$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $PSScriptRoot
$BirdDir = Join-Path $RootDir 'assets\characters\bluebird'
$RawDir = Join-Path $BirdDir 'raw'
$FramesDir = Join-Path $BirdDir 'frames'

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

public class BluebirdFrameSpec {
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

public class BluebirdAnimMeta {
    public string Name;
    public string Label;
    public int Row;
    public int Count;
    public double Fps;
    public bool Loop;
    public string Hotkey;
}

public static class BluebirdSlicer {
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
        // Sheet 3 (punch) F2|F3 diagonal split (bestX=1020 at y=638..702)
        if (rule == "s3_f2" && sx > 1020 && sy < 540) return true;
        if (rule == "s3_f3" && sx < 1070 && sy > 545) return true;
        // Sheet 2 R0 (skill3) F2|F3 diagonal split (bestX=1043 at y=151..459)
        if (rule == "s2_r0_f2" && ((sx > 985 && sy < 305) || sx > 1052)) return true;
        if (rule == "s2_r0_f3" && sx < 1050 && sy > 310) return true;
        // Sheet 2 R1 (skill4) F0|F1 split at 328
        if (rule == "s2_r1_f0" && sx > 328) return true;
        if (rule == "s2_r1_f1" && sx < 328) return true;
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
        BluebirdFrameSpec spec,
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

    static string BuildJson(List<BluebirdAnimMeta> anims, List<BluebirdFrameSpec> specs) {
        StringBuilder sb = new StringBuilder();
        sb.AppendLine("{");
        sb.AppendLine("  \"character\": \"bluebird\",");
        sb.AppendLine("  \"displayName\": \"Chim Xanh\",");
        sb.AppendLine("  \"image\": \"bluebird_spritesheet.png\",");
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
            BluebirdAnimMeta am = anims[i];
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
        Console.WriteLine("Loaded bluebird sheet1 (" + w1 + "x" + h1 + "), sheet2 (" + w2 + "x" + h2 + "), sheet3 (" + w3 + "x" + h3 + ")");

        List<BluebirdAnimMeta> anims = new List<BluebirdAnimMeta> {
            new BluebirdAnimMeta { Name = "idle",   Label = "Đứng (Idle)",                      Row = 0, Count = 6, Fps = 8,   Loop = true,  Hotkey = "" },
            new BluebirdAnimMeta { Name = "walk",   Label = "Di chuyển (Walk)",                 Row = 1, Count = 4, Fps = 10,  Loop = true,  Hotkey = "A/D" },
            new BluebirdAnimMeta { Name = "jump",   Label = "Nhảy (Jump)",                      Row = 2, Count = 2, Fps = 6,   Loop = false, Hotkey = "L / LL" },
            new BluebirdAnimMeta { Name = "hurt",   Label = "Bị đòn (Hurt)",                    Row = 3, Count = 2, Fps = 8,   Loop = false, Hotkey = "" },
            new BluebirdAnimMeta { Name = "block",  Label = "Đỡ đòn (Block)",                   Row = 4, Count = 2, Fps = 8,   Loop = false, Hotkey = "S" },
            new BluebirdAnimMeta { Name = "punch",  Label = "Đánh thường: Đập Biển & Đá Hoảng", Row = 5, Count = 6, Fps = 16,  Loop = false, Hotkey = "J" },
            new BluebirdAnimMeta { Name = "skill1", Label = "Chiêu 1: Quỳ Gối Tạo Khiên",       Row = 6, Count = 6, Fps = 11,  Loop = false, Hotkey = "K" },
            new BluebirdAnimMeta { Name = "skill2", Label = "Chiêu 2: Phi Mũ Xoáy Hút",         Row = 7, Count = 6, Fps = 12,  Loop = false, Hotkey = "U" },
            new BluebirdAnimMeta { Name = "skill3", Label = "Chiêu 3: Trải Thảm Cỏ Gai",        Row = 8, Count = 6, Fps = 11,  Loop = false, Hotkey = "I" },
            new BluebirdAnimMeta { Name = "skill4", Label = "Chiêu 4: Mưa Biển TÔI BỊ NGU!",    Row = 9, Count = 6, Fps = 7.0, Loop = false, Hotkey = "O" }
        };

        List<BluebirdFrameSpec> specs = new List<BluebirdFrameSpec> {
            // Row 0: idle (6-frame breathing bob cycling sheet1 R0 cols 0,1,2,3,2,1)
            new BluebirdFrameSpec { Anim = "idle", Row = 0, Index = 0, Sheet = 1, X0 = 36,  Y0 = 60, X1 = 278,  Y1 = 274, RowGroundY = 262, Scale = 0.96, SquashX = 1.000, SquashY = 1.000 },
            new BluebirdFrameSpec { Anim = "idle", Row = 0, Index = 1, Sheet = 1, X0 = 282, Y0 = 60, X1 = 522,  Y1 = 274, RowGroundY = 262, Scale = 0.96, SquashX = 1.018, SquashY = 0.972 },
            new BluebirdFrameSpec { Anim = "idle", Row = 0, Index = 2, Sheet = 1, X0 = 524, Y0 = 60, X1 = 764,  Y1 = 274, RowGroundY = 262, Scale = 0.96, SquashX = 1.032, SquashY = 0.946 },
            new BluebirdFrameSpec { Anim = "idle", Row = 0, Index = 3, Sheet = 1, X0 = 767, Y0 = 60, X1 = 1008, Y1 = 274, RowGroundY = 262, Scale = 0.96, SquashX = 1.022, SquashY = 0.962 },
            new BluebirdFrameSpec { Anim = "idle", Row = 0, Index = 4, Sheet = 1, X0 = 524, Y0 = 60, X1 = 764,  Y1 = 274, RowGroundY = 262, Scale = 0.96, SquashX = 1.010, SquashY = 0.984 },
            new BluebirdFrameSpec { Anim = "idle", Row = 0, Index = 5, Sheet = 1, X0 = 282, Y0 = 60, X1 = 522,  Y1 = 274, RowGroundY = 262, Scale = 0.96, SquashX = 0.994, SquashY = 1.010 },

            // Row 1: walk (sheet1 R0 cols 4..7)
            new BluebirdFrameSpec { Anim = "walk", Row = 1, Index = 0, Sheet = 1, X0 = 1012, Y0 = 60, X1 = 1252, Y1 = 274, RowGroundY = 262, Scale = 0.96 },
            new BluebirdFrameSpec { Anim = "walk", Row = 1, Index = 1, Sheet = 1, X0 = 1255, Y0 = 60, X1 = 1494, Y1 = 274, RowGroundY = 262, Scale = 0.96 },
            new BluebirdFrameSpec { Anim = "walk", Row = 1, Index = 2, Sheet = 1, X0 = 1496, Y0 = 60, X1 = 1735, Y1 = 274, RowGroundY = 262, Scale = 0.96 },
            new BluebirdFrameSpec { Anim = "walk", Row = 1, Index = 3, Sheet = 1, X0 = 1737, Y0 = 60, X1 = 1978, Y1 = 274, RowGroundY = 262, Scale = 0.96 },

            // Row 2: jump (sheet1 R1 cols 0..1)
            new BluebirdFrameSpec { Anim = "jump", Row = 2, Index = 0, Sheet = 1, X0 = 60,  Y0 = 298, X1 = 306, Y1 = 550, RowGroundY = 537, Scale = 0.90 },
            new BluebirdFrameSpec { Anim = "jump", Row = 2, Index = 1, Sheet = 1, X0 = 362, Y0 = 298, X1 = 656, Y1 = 550, RowGroundY = 537, Scale = 0.90 },

            // Row 3: hurt (sheet1 R1 cols 2..3)
            new BluebirdFrameSpec { Anim = "hurt", Row = 3, Index = 0, Sheet = 1, X0 = 706,  Y0 = 298, X1 = 950,  Y1 = 550, RowGroundY = 537, Scale = 0.90 },
            new BluebirdFrameSpec { Anim = "hurt", Row = 3, Index = 1, Sheet = 1, X0 = 1040, Y0 = 298, X1 = 1284, Y1 = 550, RowGroundY = 537, Scale = 0.90 },

            // Row 4: block (sheet1 R1 cols 4..5)
            new BluebirdFrameSpec { Anim = "block", Row = 4, Index = 0, Sheet = 1, X0 = 1370, Y0 = 298, X1 = 1606, Y1 = 550, RowGroundY = 537, Scale = 0.90 },
            new BluebirdFrameSpec { Anim = "block", Row = 4, Index = 1, Sheet = 1, X0 = 1686, Y0 = 298, X1 = 1950, Y1 = 550, RowGroundY = 537, Scale = 0.90 },

            // Row 5: punch (sheet3 R0 cols 0..5, Scale 0.52)
            new BluebirdFrameSpec { Anim = "punch", Row = 5, Index = 0, Sheet = 3, X0 = 44,   Y0 = 170, X1 = 282,  Y1 = 724, RowGroundY = 678, Scale = 0.52 },
            new BluebirdFrameSpec { Anim = "punch", Row = 5, Index = 1, Sheet = 3, X0 = 290,  Y0 = 170, X1 = 656,  Y1 = 724, RowGroundY = 678, Scale = 0.52 },
            new BluebirdFrameSpec { Anim = "punch", Row = 5, Index = 2, Sheet = 3, X0 = 652,  Y0 = 170, X1 = 1072, Y1 = 724, RowGroundY = 678, Scale = 0.52, MaskRule = "s3_f2", AnchorMaxXOffset = 225 },
            new BluebirdFrameSpec { Anim = "punch", Row = 5, Index = 3, Sheet = 3, X0 = 1014, Y0 = 170, X1 = 1402, Y1 = 724, RowGroundY = 678, Scale = 0.52, MaskRule = "s3_f3", AnchorMaxXOffset = 240 },
            new BluebirdFrameSpec { Anim = "punch", Row = 5, Index = 4, Sheet = 3, X0 = 1400, Y0 = 170, X1 = 1708, Y1 = 724, RowGroundY = 678, Scale = 0.52 },
            new BluebirdFrameSpec { Anim = "punch", Row = 5, Index = 5, Sheet = 3, X0 = 1712, Y0 = 170, X1 = 1952, Y1 = 724, RowGroundY = 678, Scale = 0.52 },

            // Row 6: skill1 (Kneel & Shield Dome, sheet1 R2 cols 0..5)
            new BluebirdFrameSpec { Anim = "skill1", Row = 6, Index = 0, Sheet = 1, X0 = 60,   Y0 = 550, X1 = 320,  Y1 = 850, RowGroundY = 834, Scale = 0.88 },
            new BluebirdFrameSpec { Anim = "skill1", Row = 6, Index = 1, Sheet = 1, X0 = 364,  Y0 = 550, X1 = 606,  Y1 = 850, RowGroundY = 834, Scale = 0.88 },
            new BluebirdFrameSpec { Anim = "skill1", Row = 6, Index = 2, Sheet = 1, X0 = 656,  Y0 = 550, X1 = 1010, Y1 = 850, RowGroundY = 834, Scale = 0.88, AnchorMaxXOffset = 210 },
            new BluebirdFrameSpec { Anim = "skill1", Row = 6, Index = 3, Sheet = 1, X0 = 1036, Y0 = 550, X1 = 1326, Y1 = 850, RowGroundY = 834, Scale = 0.88 },
            new BluebirdFrameSpec { Anim = "skill1", Row = 6, Index = 4, Sheet = 1, X0 = 1392, Y0 = 550, X1 = 1660, Y1 = 850, RowGroundY = 834, Scale = 0.88 },
            new BluebirdFrameSpec { Anim = "skill1", Row = 6, Index = 5, Sheet = 1, X0 = 1706, Y0 = 550, X1 = 1962, Y1 = 850, RowGroundY = 834, Scale = 0.88 },

            // Row 7: skill2 (Gravity Vortex Hat, sheet1 R3 cols 0..5)
            new BluebirdFrameSpec { Anim = "skill2", Row = 7, Index = 0, Sheet = 1, X0 = 54,   Y0 = 860, X1 = 240,  Y1 = 1106, RowGroundY = 1089, Scale = 0.92 },
            new BluebirdFrameSpec { Anim = "skill2", Row = 7, Index = 1, Sheet = 1, X0 = 302,  Y0 = 860, X1 = 618,  Y1 = 1106, RowGroundY = 1089, Scale = 0.92 },
            new BluebirdFrameSpec { Anim = "skill2", Row = 7, Index = 2, Sheet = 1, X0 = 654,  Y0 = 860, X1 = 1030, Y1 = 1106, RowGroundY = 1089, Scale = 0.92, AnchorMaxXOffset = 210 },
            new BluebirdFrameSpec { Anim = "skill2", Row = 7, Index = 3, Sheet = 1, X0 = 1044, Y0 = 860, X1 = 1380, Y1 = 1106, RowGroundY = 1089, Scale = 0.92, AnchorMaxXOffset = 215 },
            new BluebirdFrameSpec { Anim = "skill2", Row = 7, Index = 4, Sheet = 1, X0 = 1388, Y0 = 860, X1 = 1666, Y1 = 1106, RowGroundY = 1089, Scale = 0.92 },
            new BluebirdFrameSpec { Anim = "skill2", Row = 7, Index = 5, Sheet = 1, X0 = 1708, Y0 = 860, X1 = 1962, Y1 = 1106, RowGroundY = 1089, Scale = 0.92 },

            // Row 8: skill3 (Spiky Grass Mat Trap, sheet2 R0 cols 0..5, Scale 0.62)
            new BluebirdFrameSpec { Anim = "skill3", Row = 8, Index = 0, Sheet = 2, X0 = 44,   Y0 = 86, X1 = 344,  Y1 = 518, RowGroundY = 496, Scale = 0.62 },
            new BluebirdFrameSpec { Anim = "skill3", Row = 8, Index = 1, Sheet = 2, X0 = 348,  Y0 = 86, X1 = 694,  Y1 = 518, RowGroundY = 496, Scale = 0.62 },
            new BluebirdFrameSpec { Anim = "skill3", Row = 8, Index = 2, Sheet = 2, X0 = 696,  Y0 = 86, X1 = 1060, Y1 = 518, RowGroundY = 496, Scale = 0.62, MaskRule = "s2_r0_f2", AnchorMaxXOffset = 230 },
            new BluebirdFrameSpec { Anim = "skill3", Row = 8, Index = 3, Sheet = 2, X0 = 1018, Y0 = 86, X1 = 1438, Y1 = 518, RowGroundY = 496, Scale = 0.62, MaskRule = "s2_r0_f3", AnchorMaxXOffset = 240 },
            new BluebirdFrameSpec { Anim = "skill3", Row = 8, Index = 4, Sheet = 2, X0 = 1440, Y0 = 86, X1 = 1700, Y1 = 518, RowGroundY = 496, Scale = 0.62 },
            new BluebirdFrameSpec { Anim = "skill3", Row = 8, Index = 5, Sheet = 2, X0 = 1718, Y0 = 86, X1 = 1942, Y1 = 518, RowGroundY = 496, Scale = 0.62 },

            // Row 9: skill4 (Giant Sign Storm, sheet2 R1 cols 0..5, Scale 0.58)
            new BluebirdFrameSpec { Anim = "skill4", Row = 9, Index = 0, Sheet = 2, X0 = 32,   Y0 = 582, X1 = 330,  Y1 = 1058, RowGroundY = 1034, Scale = 0.58, MaskRule = "s2_r1_f0" },
            new BluebirdFrameSpec { Anim = "skill4", Row = 9, Index = 1, Sheet = 2, X0 = 326,  Y0 = 582, X1 = 674,  Y1 = 1058, RowGroundY = 1034, Scale = 0.58, MaskRule = "s2_r1_f1" },
            new BluebirdFrameSpec { Anim = "skill4", Row = 9, Index = 2, Sheet = 2, X0 = 676,  Y0 = 582, X1 = 1044, Y1 = 1058, RowGroundY = 1034, Scale = 0.58 },
            new BluebirdFrameSpec { Anim = "skill4", Row = 9, Index = 3, Sheet = 2, X0 = 1046, Y0 = 582, X1 = 1428, Y1 = 1058, RowGroundY = 1034, Scale = 0.58 },
            new BluebirdFrameSpec { Anim = "skill4", Row = 9, Index = 4, Sheet = 2, X0 = 1432, Y0 = 582, X1 = 1716, Y1 = 1058, RowGroundY = 1034, Scale = 0.58 },
            new BluebirdFrameSpec { Anim = "skill4", Row = 9, Index = 5, Sheet = 2, X0 = 1724, Y0 = 582, X1 = 1948, Y1 = 1058, RowGroundY = 1034, Scale = 0.58 }
        };

        int totalClipped = 0;

        using (Bitmap master = new Bitmap(Cols * CellW, Rows * CellH, PixelFormat.Format32bppArgb)) {
            using (Graphics mg = Graphics.FromImage(master)) {
                mg.Clear(Color.Transparent);
                mg.CompositingMode = CompositingMode.SourceCopy;
            }

            foreach (BluebirdFrameSpec spec in specs) {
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

            string masterPath = Path.Combine(outDir, "bluebird_spritesheet.png");
            master.Save(masterPath, ImageFormat.Png);
            Console.WriteLine("Saved master: " + masterPath + " (" + master.Width + "x" + master.Height + ")");

            string json = BuildJson(anims, specs);
            File.WriteAllText(Path.Combine(outDir, "bluebird_spritesheet.json"), json, new UTF8Encoding(false));
            string jsContent = "window.CHARACTER_SHEETS = window.CHARACTER_SHEETS || {};\n"
                + "window.CHARACTER_SHEETS.bluebird = " + json + ";\n"
                + "window.BLUEBIRD_SPRITESHEET = window.CHARACTER_SHEETS.bluebird;\n";
            File.WriteAllText(Path.Combine(outDir, "bluebird_spritesheet.js"), jsContent, new UTF8Encoding(false));

            SavePreview(master, previewOut);
            Console.WriteLine("Preview saved: " + previewOut);
        }
        Console.WriteLine("SUMMARY: " + specs.Count + " frames, total clipped = " + totalClipped);
    }
}
'@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing
[BluebirdSlicer]::Run($Sheet1Path, $Sheet2Path, $Sheet3Path, $BirdDir, $FramesDir, $PreviewOut)
