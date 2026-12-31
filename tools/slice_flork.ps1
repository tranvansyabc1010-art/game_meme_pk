param(
    [string]$VerifyDir = 'C:\Users\tuananh.mai\.gemini\antigravity\brain\f544e777-801c-495e-b267-b88c642dd28c\scratch'
)

$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $PSScriptRoot
$FlorkDir = Join-Path $RootDir 'assets\characters\flork'
$RawDir = Join-Path $FlorkDir 'raw'
$FramesDir = Join-Path $FlorkDir 'frames'

$Sheet1Path = Join-Path $RawDir 'sheet1.jpg'
$Sheet2Path = Join-Path $RawDir 'sheet2.jpg'
$Sheet3Path = Join-Path $RawDir 'sheet3_punch.jpg'

New-Item -ItemType Directory -Force -Path $FramesDir | Out-Null
New-Item -ItemType Directory -Force -Path $VerifyDir | Out-Null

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

public class FlorkFrameSpec {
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
    public int[,] SeedPoints;
}

public class FlorkAnimMeta {
    public string Name;
    public string Label;
    public int Row;
    public int Count;
    public double Fps;
    public bool Loop;
    public string Hotkey;
}

public static class FlorkSlicer {
    const int CellW = 544;
    const int CellH = 340;
    const int PivotX = 160;
    const int PivotY = 290;
    const int Cols = 6;
    const int Rows = 10;

    static int Clamp(int v, int lo, int hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    static bool ShouldMaskOut(string rule, int srcX, int srcY) {
        if (string.IsNullOrEmpty(rule)) return false;
        return false;
    }

    static void ClearSmallWhitePocketsProtectBody(byte[] rArr, byte[] gArr, byte[] bArr, bool[] pass1, Queue<int> q, int w, int h) {
        int n = w * h;
        bool[] vis = new bool[n];
        int[] dxs = { -1, 1, 0, 0 };
        int[] dys = { 0, 0, -1, 1 };
        List<List<int>> comps = new List<List<int>>();
        int largestIdx = -1, largestCnt = 0;

        for (int y = 1; y < h - 1; y++) {
            for (int x = 1; x < w - 1; x++) {
                int idx = y * w + x;
                if (pass1[idx] || vis[idx]) continue;
                int mn = Math.Min(rArr[idx], Math.Min(gArr[idx], bArr[idx]));
                int mx = Math.Max(rArr[idx], Math.Max(gArr[idx], bArr[idx]));
                if (mn >= 232 && (mx - mn) <= 24) {
                    List<int> comp = new List<int>();
                    Queue<int> pq = new Queue<int>();
                    vis[idx] = true; pq.Enqueue(idx);
                    while (pq.Count > 0) {
                        int c = pq.Dequeue(); comp.Add(c);
                        int cx = c % w, cy = c / w;
                        for (int k = 0; k < 4; k++) {
                            int nx = cx + dxs[k], ny = cy + dys[k];
                            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                            int ni = ny * w + nx;
                            if (pass1[ni] || vis[ni]) continue;
                            int nmn = Math.Min(rArr[ni], Math.Min(gArr[ni], bArr[ni]));
                            int nmx = Math.Max(rArr[ni], Math.Max(gArr[ni], bArr[ni]));
                            if (nmn >= 228 && (nmx - nmn) <= 26) { vis[ni] = true; pq.Enqueue(ni); }
                        }
                    }
                    if (comp.Count > largestCnt) { largestCnt = comp.Count; largestIdx = comps.Count; }
                    comps.Add(comp);
                }
            }
        }

        // Protect the largest white component (Flork's sock body >= 4500px), clear every other enclosed white pocket >= 22px
        for (int ci = 0; ci < comps.Count; ci++) {
            if (ci == largestIdx && largestCnt >= 4500) continue;
            List<int> comp = comps[ci];
            if (comp.Count >= 22 && comp.Count < 4500) {
                for (int j = 0; j < comp.Count; j++) {
                    int px = comp[j];
                    if (!pass1[px]) { pass1[px] = true; q.Enqueue(px); }
                }
            }
        }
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
        FlorkFrameSpec spec,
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
            rArr[i] = 255;
            gArr[i] = 255;
            bArr[i] = 255;
            aArr[i] = 255;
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

        // Pass 1: Exterior Pure-White Flood Fill (BFS from 4 edges + optional SeedPoints)
        bool[] pass1 = new bool[n];
        Queue<int> q = new Queue<int>(n / 2);

        for (int x = 0; x < w; x++) {
            int top = x;
            int bot = (h - 1) * w + x;
            if (!pass1[top]) { pass1[top] = true; q.Enqueue(top); }
            if (!pass1[bot]) { pass1[bot] = true; q.Enqueue(bot); }
        }
        for (int y = 0; y < h; y++) {
            int left = y * w;
            int right = y * w + (w - 1);
            if (!pass1[left]) { pass1[left] = true; q.Enqueue(left); }
            if (!pass1[right]) { pass1[right] = true; q.Enqueue(right); }
        }
        if (spec.SeedPoints != null) {
            int spCount = spec.SeedPoints.GetLength(0);
            for (int i = 0; i < spCount; i++) {
                int lx = (spec.SeedPoints[i, 0] - spec.X0) + pad;
                int ly = (spec.SeedPoints[i, 1] - spec.Y0) + pad;
                if (lx >= 0 && lx < w && ly >= 0 && ly < h) {
                    int li = ly * w + lx;
                    if (!pass1[li]) { pass1[li] = true; q.Enqueue(li); }
                }
            }
        }

        int[] dxs = { -1, 1, 0, 0 };
        int[] dys = { 0, 0, -1, 1 };

        while (q.Count > 0) {
            int idx = q.Dequeue();
            aArr[idx] = 0;
            int cx = idx % w;
            int cy = idx / w;
            for (int k = 0; k < 4; k++) {
                int nx = cx + dxs[k];
                int ny = cy + dys[k];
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

        // Pass 1B: Clear trapped background white pockets (arm gaps, red aura, dropkick legs, ring) while protecting white sock body
        ClearSmallWhitePocketsProtectBody(rArr, gArr, bArr, pass1, q, w, h);
        while (q.Count > 0) {
            aArr[q.Dequeue()] = 0;
        }

        // Pass 2: Distance-limited (maxDist=5) so Flork's closed black outline protects white sock body 100%
        int maxDist = spec.Pass2MaxDist > 0 ? spec.Pass2MaxDist : 5;
        bool[] pass2 = new bool[n];
        int[] dist = new int[n];
        Queue<int> q2 = new Queue<int>(n / 2);
        for (int i = 0; i < n; i++) {
            if (pass1[i]) {
                pass2[i] = true;
                dist[i] = 0;
                q2.Enqueue(i);
            }
        }

        while (q2.Count > 0) {
            int idx = q2.Dequeue();
            int cd = dist[idx];
            if (cd >= maxDist) continue;
            int cx = idx % w;
            int cy = idx / w;
            for (int k = 0; k < 4; k++) {
                int nx = cx + dxs[k];
                int ny = cy + dys[k];
                if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                int ni = ny * w + nx;
                if (pass2[ni]) continue;
                int rv = rArr[ni], gv = gArr[ni], bv = bArr[ni];
                int minC = Math.Min(rv, Math.Min(gv, bv));
                if (minC >= 180) {
                    pass2[ni] = true;
                    dist[ni] = cd + 1;
                    q2.Enqueue(ni);

                    int maxC = Math.Max(rv, Math.Max(gv, bv));
                    int sat = maxC - minC;
                    if (minC >= 244 && sat <= 12) {
                        aArr[ni] = 0;
                    } else {
                        double a = Math.Max(0.0, Math.Min(1.0, (248.0 - minC) / 68.0));
                        if (sat > 15) {
                            a = Math.Max(a, Math.Min(1.0, sat / 85.0));
                        }
                        double denom = Math.Max(a, 0.08);
                        rArr[ni] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - rv) / denom), 0, 255);
                        gArr[ni] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - gv) / denom), 0, 255);
                        bArr[ni] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - bv) / denom), 0, 255);
                        aArr[ni] = (byte)Clamp((int)Math.Round(a * 255.0), 0, 255);
                    }
                }
            }
        }

        // Pass 3: 1-Pixel Edge Anti-Alias Cleanup
        byte[] origA = (byte[])aArr.Clone();
        for (int y = 1; y < h - 1; y++) {
            for (int x = 1; x < w - 1; x++) {
                int i = y * w + x;
                if (origA[i] != 255) continue;
                bool touchesTrans = (origA[i - 1] == 0 || origA[i + 1] == 0 || origA[i - w] == 0 || origA[i + w] == 0);
                if (!touchesTrans) continue;
                int rv = rArr[i], gv = gArr[i], bv = bArr[i];
                int minC = Math.Min(rv, Math.Min(gv, bv));
                int maxC = Math.Max(rv, Math.Max(gv, bv));
                if (minC >= 195 && (maxC - minC) <= 20) {
                    double a = Math.Max(0.0, Math.Min(1.0, (248.0 - minC) / 60.0));
                    double denom = Math.Max(a, 0.12);
                    rArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - rv) / denom), 0, 255);
                    gArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - gv) / denom), 0, 255);
                    bArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - bv) / denom), 0, 255);
                    aArr[i] = (byte)Clamp((int)Math.Round(a * 255.0), 0, 255);
                }
            }
        }

        // Pass 3B: Dark-Arena Anti-Halo Edge Polish
        for (int y = 1; y < h - 1; y++) {
            for (int x = 1; x < w - 1; x++) {
                int i = y * w + x;
                if (aArr[i] == 0) continue;
                bool touchesTrans = (origA[i - 1] == 0 || origA[i + 1] == 0 || origA[i - w] == 0 || origA[i + w] == 0);
                if (!touchesTrans && aArr[i] >= 235) continue;
                int rv = rArr[i], gv = gArr[i], bv = bArr[i];
                int minC = Math.Min(rv, Math.Min(gv, bv));
                int maxC = Math.Max(rv, Math.Max(gv, bv));
                if (minC >= 175 && (maxC - minC) <= 22) {
                    double a = Math.Min(aArr[i] / 255.0, Math.Max(0.0, Math.Min(1.0, (244.0 - minC) / 68.0)));
                    double denom = Math.Max(a, 0.14);
                    rArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - rv) / denom), 0, 255);
                    gArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - gv) / denom), 0, 255);
                    bArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - bv) / denom), 0, 255);
                    aArr[i] = (byte)Clamp((int)Math.Round(a * 255.0), 0, 255);
                }
            }
        }

        // Pass 3C: Remove tiny stray JPEG speckles (< 8px)
        Despeckle(aArr, w, h, 8);

        // Dark ink anchor for Flork
        long bxSum = 0, bCnt = 0;
        long allXSum = 0, allCnt = 0;
        int maxAnchorX = pad + (spec.AnchorMaxXOffset > 0 ? spec.AnchorMaxXOffset : cropW);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int i = y * w + x;
                if (aArr[i] < 128) continue;
                allXSum += x;
                allCnt++;
                if (x <= maxAnchorX) {
                    int rv = rArr[i], gv = gArr[i], bv = bArr[i];
                    if (rv < 45 && gv < 45 && bv < 45) {
                        bxSum += x;
                        bCnt++;
                    }
                }
            }
        }
        darkCount = (int)bCnt;
        if (bCnt >= 150) {
            anchorLocalX = (double)bxSum / bCnt;
        } else if (allCnt > 0) {
            anchorLocalX = (double)allXSum / allCnt;
        } else {
            anchorLocalX = w * 0.5;
        }
        anchorLocalY = (spec.RowGroundY - spec.Y0) + pad;

        outW = w;
        outH = h;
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

            if (Math.Abs(scaleX - 1.0) < 0.0001 && Math.Abs(scaleY - 1.0) < 0.0001) {
                return (Bitmap)src.Clone();
            }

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
                if (a == 0) {
                    dbuf[di] = dbuf[di + 1] = dbuf[di + 2] = dbuf[di + 3] = 0;
                } else if (a == 255) {
                    dbuf[di] = sbuf[si];
                    dbuf[di + 1] = sbuf[si + 1];
                    dbuf[di + 2] = sbuf[si + 2];
                    dbuf[di + 3] = 255;
                } else {
                    dbuf[di]     = (byte)Clamp((sbuf[si]     * 255 + a / 2) / a, 0, 255);
                    dbuf[di + 1] = (byte)Clamp((sbuf[si + 1] * 255 + a / 2) / a, 0, 255);
                    dbuf[di + 2] = (byte)Clamp((sbuf[si + 2] * 255 + a / 2) / a, 0, 255);
                    dbuf[di + 3] = (byte)a;
                }
            }
        }
        Marshal.Copy(dbuf, 0, dd.Scan0, dbuf.Length);
        pBmp.UnlockBits(sd);
        dst.UnlockBits(dd);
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
                    bool redFlame = (r > 195 && gr < 175 && b < 175);
                    bool goldenSpark = (r > 210 && gr > 140 && b < 170);
                    bool cyanStreak = (b > 180 && r < 150);
                    bool paleDust = (mn >= 195 && (mx - mn) <= 45);
                    if (!redFlame && !goldenSpark && !cyanStreak && !paleDust) {
                        isSolid[y * w + x] = true;
                    }
                }
            }
        }

        byte[] outBuf = (byte[])buf.Clone();
        const double inkR = 10.0, inkG = 14.0, inkB = 22.0;

        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int o = y * stride + x * 4;
                int sa = buf[o + 3];
                if (sa >= 200) continue;

                int minD2 = 99;
                for (int dy = -2; dy <= 2; dy++) {
                    int ny = y + dy;
                    if (ny < 0 || ny >= h) continue;
                    for (int dx = -2; dx <= 2; dx++) {
                        int nx = x + dx;
                        if (nx < 0 || nx >= w) continue;
                        if (isSolid[ny * w + nx]) {
                            int d2 = dx * dx + dy * dy;
                            if (d2 < minD2) minD2 = d2;
                        }
                    }
                }

                int ia = 0;
                if (minD2 <= 2) ia = 240;
                else if (minD2 <= 5) ia = 140;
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
            w = orig.Width;
            h = orig.Height;
            using (Bitmap b24 = new Bitmap(w, h, PixelFormat.Format24bppRgb)) {
                using (Graphics g = Graphics.FromImage(b24)) {
                    g.DrawImage(orig, 0, 0, w, h);
                }
                BitmapData data = b24.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
                stride = data.Stride;
                byte[] buf = new byte[stride * h];
                Marshal.Copy(data.Scan0, buf, 0, buf.Length);
                b24.UnlockBits(data);
                return buf;
            }
        }
    }

    static string BuildJson(List<FlorkAnimMeta> anims, List<FlorkFrameSpec> specs) {
        StringBuilder sb = new StringBuilder();
        sb.AppendLine("{");
        sb.AppendLine("  \"character\": \"flork\",");
        sb.AppendLine("  \"displayName\": \"Flork OK\",");
        sb.AppendLine("  \"image\": \"flork_spritesheet.png\",");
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
            FlorkAnimMeta am = anims[i];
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

    static void SaveVerifySubset(Bitmap sheet, int startRow, int rowCount, int outScaleDiv, string outPath, bool drawGrid) {
        int srcY = startRow * CellH;
        int srcH = rowCount * CellH;
        int srcW = Cols * CellW;
        int dstW = Math.Max(1, srcW / outScaleDiv);
        int dstH = Math.Max(1, srcH / outScaleDiv);

        using (Bitmap dbg = new Bitmap(dstW, dstH, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(dbg)) {
                g.Clear(Color.FromArgb(255, 27, 34, 48));
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.DrawImage(sheet, new Rectangle(0, 0, dstW, dstH), new Rectangle(0, srcY, srcW, srcH), GraphicsUnit.Pixel);

                if (drawGrid) {
                    using (Pen gridPen = new Pen(Color.FromArgb(95, 0, 220, 255), 1))
                    using (Pen groundPen = new Pen(Color.FromArgb(110, 255, 90, 90), 1))
                    using (Pen pivotPen = new Pen(Color.FromArgb(190, 255, 65, 65), 1.5f))
                    using (Font font = new Font("Consolas", Math.Max(9, 14f / outScaleDiv), FontStyle.Bold))
                    using (Brush textBrush = new SolidBrush(Color.FromArgb(220, 230, 240, 255))) {
                        for (int r = 0; r < rowCount; r++) {
                            float cy = (r * CellH) / (float)outScaleDiv;
                            float gy = (r * CellH + PivotY) / (float)outScaleDiv;
                            g.DrawLine(groundPen, 0, gy, dstW, gy);
                            for (int c = 0; c < Cols; c++) {
                                float cx = (c * CellW) / (float)outScaleDiv;
                                float px = (c * CellW + PivotX) / (float)outScaleDiv;
                                g.DrawRectangle(gridPen, cx, cy, CellW / (float)outScaleDiv, CellH / (float)outScaleDiv);
                                g.DrawLine(pivotPen, px - 6, gy, px + 6, gy);
                                g.DrawLine(pivotPen, px, gy - 10, px, gy + 10);
                                g.DrawString("R" + (startRow + r) + " F" + c, font, textBrush, cx + 4, cy + 3);
                            }
                        }
                    }
                }
            }
            dbg.Save(outPath, ImageFormat.Png);
        }
    }

    public static void Run(string sheet1Path, string sheet2Path, string sheet3Path, string florkDir, string framesDir, string verifyDir) {
        int w1, h1, st1, w2, h2, st2, w3, h3, st3;
        byte[] buf1 = ReadRgb24(sheet1Path, out w1, out h1, out st1);
        byte[] buf2 = ReadRgb24(sheet2Path, out w2, out h2, out st2);
        byte[] buf3 = ReadRgb24(sheet3Path, out w3, out h3, out st3);
        Console.WriteLine("Loaded flork sheet1 (" + w1 + "x" + h1 + "), sheet2 (" + w2 + "x" + h2 + "), sheet3 (" + w3 + "x" + h3 + ")");

        List<FlorkAnimMeta> anims = new List<FlorkAnimMeta> {
            new FlorkAnimMeta { Name = "idle",   Label = "Đứng (Idle)",                   Row = 0, Count = 6, Fps = 8,   Loop = true,  Hotkey = "" },
            new FlorkAnimMeta { Name = "walk",   Label = "Di chuyển (Walk)",              Row = 1, Count = 4, Fps = 10,  Loop = true,  Hotkey = "A/D" },
            new FlorkAnimMeta { Name = "jump",   Label = "Nhảy (Jump)",                   Row = 2, Count = 2, Fps = 6,   Loop = false, Hotkey = "K / KK" },
            new FlorkAnimMeta { Name = "hurt",   Label = "Bị đòn (Hurt)",                 Row = 3, Count = 2, Fps = 8,   Loop = false, Hotkey = "" },
            new FlorkAnimMeta { Name = "block",  Label = "Đỡ đòn (Block)",                Row = 4, Count = 2, Fps = 8,   Loop = false, Hotkey = "S" },
            new FlorkAnimMeta { Name = "skill1", Label = "Chiêu 1: Vả Chảo Chống Dính",   Row = 5, Count = 6, Fps = 14,  Loop = false, Hotkey = "J→J" },
            new FlorkAnimMeta { Name = "skill2", Label = "Chiêu 2: Rút Súng Tỉnh Bơ",     Row = 6, Count = 6, Fps = 12,  Loop = false, Hotkey = "A/D+J" },
            new FlorkAnimMeta { Name = "skill3", Label = "Chiêu 3: Song Phi Đập Mông",    Row = 7, Count = 6, Fps = 11,  Loop = false, Hotkey = "L" },
            new FlorkAnimMeta { Name = "skill4", Label = "Chiêu 4: Búng Tay OK!",         Row = 8, Count = 6, Fps = 7.5, Loop = false, Hotkey = "A/D+S+J" },
            new FlorkAnimMeta { Name = "punch",  Label = "Đánh thường: Vả Dẻo Mì",        Row = 9, Count = 6, Fps = 17,  Loop = false, Hotkey = "J" }
        };

        List<FlorkFrameSpec> specs = new List<FlorkFrameSpec> {
            // Row 0: idle (6-frame breathing squash & stretch bob cycling raw F0, F1, F2, F3, F2, F1)
            new FlorkFrameSpec { Anim = "idle", Row = 0, Index = 0, Sheet = 1, X0 = 70,   Y0 = 46, X1 = 248,  Y1 = 280, RowGroundY = 268, Scale = 0.925, SquashX = 1.000, SquashY = 1.000 },
            new FlorkFrameSpec { Anim = "idle", Row = 0, Index = 1, Sheet = 1, X0 = 310,  Y0 = 46, X1 = 492,  Y1 = 280, RowGroundY = 268, Scale = 0.925, SquashX = 1.022, SquashY = 0.966 },
            new FlorkFrameSpec { Anim = "idle", Row = 0, Index = 2, Sheet = 1, X0 = 556,  Y0 = 46, X1 = 734,  Y1 = 280, RowGroundY = 268, Scale = 0.925, SquashX = 1.046, SquashY = 0.930 },
            new FlorkFrameSpec { Anim = "idle", Row = 0, Index = 3, Sheet = 1, X0 = 796,  Y0 = 46, X1 = 974,  Y1 = 280, RowGroundY = 268, Scale = 0.925, SquashX = 1.036, SquashY = 0.946 },
            new FlorkFrameSpec { Anim = "idle", Row = 0, Index = 4, Sheet = 1, X0 = 556,  Y0 = 46, X1 = 734,  Y1 = 280, RowGroundY = 268, Scale = 0.925, SquashX = 1.014, SquashY = 0.980 },
            new FlorkFrameSpec { Anim = "idle", Row = 0, Index = 5, Sheet = 1, X0 = 310,  Y0 = 46, X1 = 492,  Y1 = 280, RowGroundY = 268, Scale = 0.925, SquashX = 0.990, SquashY = 1.014 },

            // Row 1: walk
            new FlorkFrameSpec { Anim = "walk", Row = 1, Index = 0, Sheet = 1, X0 = 1022, Y0 = 46, X1 = 1218, Y1 = 280, RowGroundY = 268, Scale = 0.925 },
            new FlorkFrameSpec { Anim = "walk", Row = 1, Index = 1, Sheet = 1, X0 = 1272, Y0 = 46, X1 = 1452, Y1 = 280, RowGroundY = 268, Scale = 0.925 },
            new FlorkFrameSpec { Anim = "walk", Row = 1, Index = 2, Sheet = 1, X0 = 1530, Y0 = 46, X1 = 1680, Y1 = 280, RowGroundY = 268, Scale = 0.925 },
            new FlorkFrameSpec { Anim = "walk", Row = 1, Index = 3, Sheet = 1, X0 = 1758, Y0 = 46, X1 = 1932, Y1 = 280, RowGroundY = 268, Scale = 0.925 },

            // Row 2: jump
            new FlorkFrameSpec { Anim = "jump", Row = 2, Index = 0, Sheet = 1, X0 = 84,   Y0 = 308, X1 = 294,  Y1 = 556, RowGroundY = 543, Scale = 0.925 },
            new FlorkFrameSpec { Anim = "jump", Row = 2, Index = 1, Sheet = 1, X0 = 416,  Y0 = 308, X1 = 622,  Y1 = 556, RowGroundY = 543, Scale = 0.925 },

            // Row 3: hurt
            new FlorkFrameSpec { Anim = "hurt", Row = 3, Index = 0, Sheet = 1, X0 = 716,  Y0 = 308, X1 = 948,  Y1 = 556, RowGroundY = 543, Scale = 0.925 },
            new FlorkFrameSpec { Anim = "hurt", Row = 3, Index = 1, Sheet = 1, X0 = 1062, Y0 = 308, X1 = 1288, Y1 = 556, RowGroundY = 543, Scale = 0.925 },

            // Row 4: block
            new FlorkFrameSpec { Anim = "block", Row = 4, Index = 0, Sheet = 1, X0 = 1402, Y0 = 308, X1 = 1564, Y1 = 556, RowGroundY = 543, Scale = 0.925 },
            new FlorkFrameSpec { Anim = "block", Row = 4, Index = 1, Sheet = 1, X0 = 1700, Y0 = 308, X1 = 1914, Y1 = 556, RowGroundY = 543, Scale = 0.925 },

            // Row 5: skill1 (Frying Pan BONK)
            new FlorkFrameSpec { Anim = "skill1", Row = 5, Index = 0, Sheet = 1, X0 = 64,   Y0 = 562, X1 = 268,  Y1 = 834, RowGroundY = 821, Scale = 0.925 },
            new FlorkFrameSpec { Anim = "skill1", Row = 5, Index = 1, Sheet = 1, X0 = 348,  Y0 = 562, X1 = 620,  Y1 = 834, RowGroundY = 821, Scale = 0.925 },
            new FlorkFrameSpec { Anim = "skill1", Row = 5, Index = 2, Sheet = 1, X0 = 698,  Y0 = 562, X1 = 988,  Y1 = 834, RowGroundY = 821, Scale = 0.925, AnchorMaxXOffset = 155 },
            new FlorkFrameSpec { Anim = "skill1", Row = 5, Index = 3, Sheet = 1, X0 = 1032, Y0 = 562, X1 = 1366, Y1 = 834, RowGroundY = 821, Scale = 0.925, AnchorMaxXOffset = 155 },
            new FlorkFrameSpec { Anim = "skill1", Row = 5, Index = 4, Sheet = 1, X0 = 1410, Y0 = 562, X1 = 1672, Y1 = 834, RowGroundY = 821, Scale = 0.925, AnchorMaxXOffset = 155 },
            new FlorkFrameSpec { Anim = "skill1", Row = 5, Index = 5, Sheet = 1, X0 = 1702, Y0 = 562, X1 = 1886, Y1 = 834, RowGroundY = 821, Scale = 0.925 },

            // Row 6: skill2 (Casual Pistol Bullet)
            new FlorkFrameSpec { Anim = "skill2", Row = 6, Index = 0, Sheet = 1, X0 = 84,   Y0 = 852, X1 = 262,  Y1 = 1102, RowGroundY = 1086, Scale = 0.925 },
            new FlorkFrameSpec { Anim = "skill2", Row = 6, Index = 1, Sheet = 1, X0 = 352,  Y0 = 852, X1 = 600,  Y1 = 1102, RowGroundY = 1086, Scale = 0.925, AnchorMaxXOffset = 155 },
            new FlorkFrameSpec { Anim = "skill2", Row = 6, Index = 2, Sheet = 1, X0 = 604,  Y0 = 852, X1 = 966,  Y1 = 1102, RowGroundY = 1086, Scale = 0.925, AnchorMaxXOffset = 155 },
            new FlorkFrameSpec { Anim = "skill2", Row = 6, Index = 3, Sheet = 1, X0 = 970,  Y0 = 852, X1 = 1254, Y1 = 1102, RowGroundY = 1086, Scale = 0.925, AnchorMaxXOffset = 165 },
            new FlorkFrameSpec { Anim = "skill2", Row = 6, Index = 4, Sheet = 1, X0 = 1374, Y0 = 852, X1 = 1590, Y1 = 1102, RowGroundY = 1086, Scale = 0.925, AnchorMaxXOffset = 155 },
            new FlorkFrameSpec { Anim = "skill2", Row = 6, Index = 5, Sheet = 1, X0 = 1732, Y0 = 852, X1 = 1888, Y1 = 1102, RowGroundY = 1086, Scale = 0.925 },

            // Row 7: skill3 (Flying Dropkick Butt-Crash, sheet 2)
            new FlorkFrameSpec { Anim = "skill3", Row = 7, Index = 0, Sheet = 2, X0 = 112,  Y0 = 306, X1 = 310,  Y1 = 600, RowGroundY = 558, Scale = 0.78 },
            new FlorkFrameSpec { Anim = "skill3", Row = 7, Index = 1, Sheet = 2, X0 = 356,  Y0 = 306, X1 = 647,  Y1 = 600, RowGroundY = 558, Scale = 0.78, AnchorMaxXOffset = 200 },
            new FlorkFrameSpec { Anim = "skill3", Row = 7, Index = 2, Sheet = 2, X0 = 647,  Y0 = 306, X1 = 993,  Y1 = 600, RowGroundY = 558, Scale = 0.78, AnchorMaxXOffset = 220 },
            new FlorkFrameSpec { Anim = "skill3", Row = 7, Index = 3, Sheet = 2, X0 = 993,  Y0 = 306, X1 = 1352, Y1 = 600, RowGroundY = 558, Scale = 0.78, AnchorMaxXOffset = 230 },
            new FlorkFrameSpec { Anim = "skill3", Row = 7, Index = 4, Sheet = 2, X0 = 1368, Y0 = 306, X1 = 1608, Y1 = 600, RowGroundY = 558, Scale = 0.78 },
            new FlorkFrameSpec { Anim = "skill3", Row = 7, Index = 5, Sheet = 2, X0 = 1698, Y0 = 306, X1 = 1900, Y1 = 600, RowGroundY = 558, Scale = 0.78 },

            // Row 8: skill4 (Crimson Rage -> Finger-Snap OK Stamp, sheet 2)
            new FlorkFrameSpec { Anim = "skill4", Row = 8, Index = 0, Sheet = 2, X0 = 38,   Y0 = 628, X1 = 360,  Y1 = 1030, RowGroundY = 1004, Scale = 0.75, Pass2MaxDist = 14 },
            new FlorkFrameSpec { Anim = "skill4", Row = 8, Index = 1, Sheet = 2, X0 = 394,  Y0 = 628, X1 = 696,  Y1 = 1030, RowGroundY = 1004, Scale = 0.75, AnchorMaxXOffset = 200 },
            new FlorkFrameSpec { Anim = "skill4", Row = 8, Index = 2, Sheet = 2, X0 = 708,  Y0 = 628, X1 = 1020, Y1 = 1030, RowGroundY = 1004, Scale = 0.75, AnchorMaxXOffset = 200 },
            new FlorkFrameSpec { Anim = "skill4", Row = 8, Index = 3, Sheet = 2, X0 = 1020, Y0 = 628, X1 = 1302, Y1 = 1030, RowGroundY = 1004, Scale = 0.75 },
            new FlorkFrameSpec { Anim = "skill4", Row = 8, Index = 4, Sheet = 2, X0 = 1364, Y0 = 628, X1 = 1606, Y1 = 1030, RowGroundY = 1004, Scale = 0.75 },
            new FlorkFrameSpec { Anim = "skill4", Row = 8, Index = 5, Sheet = 2, X0 = 1708, Y0 = 628, X1 = 1890, Y1 = 1030, RowGroundY = 1004, Scale = 0.75 },

            // Row 9: punch (Noodle Slap, sheet 3)
            new FlorkFrameSpec { Anim = "punch", Row = 9, Index = 0, Sheet = 3, X0 = 46,   Y0 = 262, X1 = 326,  Y1 = 600, RowGroundY = 585, Scale = 0.74 },
            new FlorkFrameSpec { Anim = "punch", Row = 9, Index = 1, Sheet = 3, X0 = 350,  Y0 = 262, X1 = 662,  Y1 = 600, RowGroundY = 585, Scale = 0.74, AnchorMaxXOffset = 200 },
            new FlorkFrameSpec { Anim = "punch", Row = 9, Index = 2, Sheet = 3, X0 = 668,  Y0 = 262, X1 = 948,  Y1 = 600, RowGroundY = 585, Scale = 0.74 },
            new FlorkFrameSpec { Anim = "punch", Row = 9, Index = 3, Sheet = 3, X0 = 994,  Y0 = 262, X1 = 1402, Y1 = 600, RowGroundY = 585, Scale = 0.74, AnchorMaxXOffset = 215 },
            new FlorkFrameSpec { Anim = "punch", Row = 9, Index = 4, Sheet = 3, X0 = 1430, Y0 = 262, X1 = 1672, Y1 = 600, RowGroundY = 585, Scale = 0.74 },
            new FlorkFrameSpec { Anim = "punch", Row = 9, Index = 5, Sheet = 3, X0 = 1720, Y0 = 262, X1 = 1942, Y1 = 600, RowGroundY = 585, Scale = 0.74 }
        };

        int totalClipped = 0;

        using (Bitmap master = new Bitmap(Cols * CellW, Rows * CellH, PixelFormat.Format32bppArgb)) {
            using (Graphics mg = Graphics.FromImage(master)) {
                mg.Clear(Color.Transparent);
                mg.CompositingMode = CompositingMode.SourceCopy;
            }

            foreach (FlorkFrameSpec spec in specs) {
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
                rw = scaledArgb.Width;
                rh = scaledArgb.Height;

                double scaledAx = axLocal * sx;
                double scaledAy = ayLocal * sy;

                int pasteX = (int)Math.Round(PivotX - scaledAx) + spec.ExtraOffsetX - 2;
                int pasteY = (int)Math.Round(PivotY - scaledAy) + spec.ExtraOffsetY - 2;

                BitmapData sd = scaledArgb.LockBits(new Rectangle(0, 0, rw, rh), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                byte[] sbuf = new byte[sd.Stride * rh];
                Marshal.Copy(sd.Scan0, sbuf, 0, sbuf.Length);
                scaledArgb.UnlockBits(sd);

                int minDx = 9999, minDy = 9999, maxDx = -9999, maxDy = -9999;
                int clipped = 0;
                for (int y = 0; y < rh; y++) {
                    for (int x = 0; x < rw; x++) {
                        byte a = sbuf[y * sd.Stride + x * 4 + 3];
                        if (a <= 15) continue;
                        int dx = pasteX + x;
                        int dy = pasteY + y;
                        if (dx < minDx) minDx = dx;
                        if (dx > maxDx) maxDx = dx;
                        if (dy < minDy) minDy = dy;
                        if (dy > maxDy) maxDy = dy;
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

                    int cellX = spec.Index * CellW;
                    int cellY = spec.Row * CellH;
                    using (Graphics mg = Graphics.FromImage(master)) {
                        mg.CompositingMode = CompositingMode.SourceCopy;
                        mg.DrawImageUnscaled(cell, cellX, cellY);
                    }
                }
                scaledArgb.Dispose();

                Console.WriteLine(string.Format(
                    CultureInfo.InvariantCulture,
                    "[{0,-8} F{1}] s{2} x={3,4}..{4,4} y={5,4}..{6,4} darkN={7,5} -> placed x={8,3}..{9,3} y={10,3}..{11,3} clip={12}",
                    spec.Anim, spec.Index, spec.Sheet,
                    spec.X0, spec.X1, spec.Y0, spec.Y1,
                    darkCnt, minDx, maxDx, minDy, maxDy, clipped
                ));
            }

            string masterPath = Path.Combine(florkDir, "flork_spritesheet.png");
            master.Save(masterPath, ImageFormat.Png);
            Console.WriteLine("Saved master spritesheet: " + masterPath + " (" + master.Width + "x" + master.Height + ")");

            string json = BuildJson(anims, specs);
            File.WriteAllText(Path.Combine(florkDir, "flork_spritesheet.json"), json, new UTF8Encoding(false));
            string jsContent = "window.CHARACTER_SHEETS = window.CHARACTER_SHEETS || {};\n"
                + "window.CHARACTER_SHEETS.flork = " + json + ";\n"
                + "window.FLORK_SPRITESHEET = window.CHARACTER_SHEETS.flork;\n";
            File.WriteAllText(Path.Combine(florkDir, "flork_spritesheet.js"), jsContent, new UTF8Encoding(false));
            Console.WriteLine("Saved JSON + JS metadata.");

            SaveVerifySubset(master, 0, 10, 2, Path.Combine(verifyDir, "flork_verify_dark_sheet.png"), true);
            SaveVerifySubset(master, 0, 5, 1, Path.Combine(verifyDir, "flork_verify_rows_0_4.png"), true);
            SaveVerifySubset(master, 5, 2, 1, Path.Combine(verifyDir, "flork_verify_rows_5_6.png"), true);
            SaveVerifySubset(master, 7, 3, 1, Path.Combine(verifyDir, "flork_verify_rows_7_9.png"), true);
            Console.WriteLine("Saved verification renders to: " + verifyDir);
        }

        Console.WriteLine("SUMMARY: " + specs.Count + " frames processed, total clipped pixels (alpha>15) = " + totalClipped);
        if (totalClipped > 0) {
            Console.WriteLine("WARNING: Some pixels were clipped outside the cell bounds!");
        }
    }
}
'@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing
[FlorkSlicer]::Run($Sheet1Path, $Sheet2Path, $Sheet3Path, $FlorkDir, $FramesDir, $VerifyDir)
