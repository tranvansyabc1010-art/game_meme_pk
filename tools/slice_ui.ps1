param(
    [string]$PreviewOut = 'C:\Users\tuananh.mai\.gemini\antigravity\brain\f544e777-801c-495e-b267-b88c642dd28c\ui_buttons_preview.png'
)

$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $PSScriptRoot
$UiDir = Join-Path $RootDir 'assets\ui'
$RawPath = Join-Path $UiDir 'raw_buttons.jpg'

$cs = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class UiCrop {
    public string Name;
    public int X0, Y0, X1, Y1;
    public int Pass2MaxDist = 14;
}

public static class UiSlicer {
    static int Clamp(int v, int lo, int hi) { return v < lo ? lo : (v > hi ? hi : v); }

    static byte[] Load24(string path, out int w, out int h, out int st) {
        using (Bitmap orig = new Bitmap(path)) {
            w = orig.Width; h = orig.Height;
            using (Bitmap b = new Bitmap(w, h, PixelFormat.Format24bppRgb)) {
                using (Graphics g = Graphics.FromImage(b)) g.DrawImage(orig, 0, 0, w, h);
                BitmapData d = b.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
                st = d.Stride;
                byte[] buf = new byte[st * h];
                Marshal.Copy(d.Scan0, buf, 0, buf.Length);
                b.UnlockBits(d);
                return buf;
            }
        }
    }

    static Bitmap SliceOne(byte[] src, int sw, int sh, int st, UiCrop spec) {
        int pad = 2;
        int cw = spec.X1 - spec.X0 + 1;
        int ch = spec.Y1 - spec.Y0 + 1;
        int w = cw + pad * 2, h = ch + pad * 2, n = w * h;
        byte[] rArr = new byte[n], gArr = new byte[n], bArr = new byte[n], aArr = new byte[n];
        for (int i = 0; i < n; i++) { rArr[i] = gArr[i] = bArr[i] = aArr[i] = 255; }

        for (int dy = 0; dy < ch; dy++) {
            int sy = spec.Y0 + dy; if (sy < 0 || sy >= sh) continue;
            for (int dx = 0; dx < cw; dx++) {
                int sx = spec.X0 + dx; if (sx < 0 || sx >= sw) continue;
                int si = sy * st + sx * 3;
                int di = (dy + pad) * w + (dx + pad);
                bArr[di] = src[si]; gArr[di] = src[si + 1]; rArr[di] = src[si + 2];
            }
        }

        // Pass 1: Exterior pure-white BFS flood fill
        bool[] pass1 = new bool[n];
        Queue<int> q = new Queue<int>(n / 2);
        for (int x = 0; x < w; x++) {
            int top = x, bot = (h - 1) * w + x;
            if (!pass1[top]) { pass1[top] = true; q.Enqueue(top); }
            if (!pass1[bot]) { pass1[bot] = true; q.Enqueue(bot); }
        }
        for (int y = 0; y < h; y++) {
            int l = y * w, r = y * w + (w - 1);
            if (!pass1[l]) { pass1[l] = true; q.Enqueue(l); }
            if (!pass1[r]) { pass1[r] = true; q.Enqueue(r); }
        }
        int[] dxs = { -1, 1, 0, 0 }, dys = { 0, 0, -1, 1 };
        while (q.Count > 0) {
            int idx = q.Dequeue(); aArr[idx] = 0;
            int cx = idx % w, cy = idx / w;
            for (int k = 0; k < 4; k++) {
                int nx = cx + dxs[k], ny = cy + dys[k];
                if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                int ni = ny * w + nx; if (pass1[ni]) continue;
                int rv = rArr[ni], gv = gArr[ni], bv = bArr[ni];
                int mn = Math.Min(rv, Math.Min(gv, bv)), mx = Math.Max(rv, Math.Max(gv, bv));
                if (mn >= 238 && (mx - mn) <= 16) { pass1[ni] = true; q.Enqueue(ni); }
            }
        }

        // Pass 2: Distance-limited soft-glow / shadow unmixing
        bool[] pass2 = new bool[n];
        int[] dist = new int[n];
        Queue<int> q2 = new Queue<int>(n / 2);
        for (int i = 0; i < n; i++) {
            if (pass1[i]) { pass2[i] = true; dist[i] = 0; q2.Enqueue(i); }
        }
        while (q2.Count > 0) {
            int idx = q2.Dequeue();
            int cd = dist[idx]; if (cd >= spec.Pass2MaxDist) continue;
            int cx = idx % w, cy = idx / w;
            for (int k = 0; k < 4; k++) {
                int nx = cx + dxs[k], ny = cy + dys[k];
                if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                int ni = ny * w + nx; if (pass2[ni]) continue;
                int rv = rArr[ni], gv = gArr[ni], bv = bArr[ni];
                int mn = Math.Min(rv, Math.Min(gv, bv));
                if (mn >= 182) {
                    pass2[ni] = true; dist[ni] = cd + 1; q2.Enqueue(ni);
                    int mx = Math.Max(rv, Math.Max(gv, bv));
                    int sat = mx - mn;
                    if (mn >= 242 && sat <= 12) {
                        aArr[ni] = 0;
                    } else {
                        double a = Math.Max(0.0, Math.Min(1.0, (245.0 - mn) / 68.0));
                        if (sat > 15) a = Math.Max(a, Math.Min(1.0, sat / 80.0));
                        double denom = Math.Max(a, 0.12);
                        rArr[ni] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - rv) / denom), 0, 255);
                        gArr[ni] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - gv) / denom), 0, 255);
                        bArr[ni] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - bv) / denom), 0, 255);
                        aArr[ni] = (byte)Clamp((int)Math.Round(a * 255.0), 0, 255);
                    }
                }
            }
        }

        // Pass 3: Dark-arena anti-halo edge polish
        byte[] origA = (byte[])aArr.Clone();
        for (int y = 1; y < h - 1; y++) {
            for (int x = 1; x < w - 1; x++) {
                int i = y * w + x;
                if (aArr[i] == 0) continue;
                bool touchesT = origA[i - 1] == 0 || origA[i + 1] == 0 || origA[i - w] == 0 || origA[i + w] == 0;
                if (!touchesT) continue;
                int rv = rArr[i], gv = gArr[i], bv = bArr[i];
                int mn = Math.Min(rv, Math.Min(gv, bv)), mx = Math.Max(rv, Math.Max(gv, bv));
                if (mn >= 180 && (mx - mn) <= 22) {
                    double a = Math.Min(aArr[i] / 255.0, Math.Max(0.0, Math.Min(1.0, (242.0 - mn) / 68.0)));
                    double denom = Math.Max(a, 0.14);
                    rArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - rv) / denom), 0, 255);
                    gArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - gv) / denom), 0, 255);
                    bArr[i] = (byte)Clamp((int)Math.Round(255.0 - (255.0 - bv) / denom), 0, 255);
                    aArr[i] = (byte)Clamp((int)Math.Round(a * 255.0), 0, 255);
                }
            }
        }

        // Tight auto-crop (a > 12, 4px pad)
        int minX = w, maxX = -1, minY = h, maxY = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                if (aArr[y * w + x] > 12) {
                    if (x < minX) minX = x; if (x > maxX) maxX = x;
                    if (y < minY) minY = y; if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX < minX) { minX = 0; maxX = w - 1; minY = 0; maxY = h - 1; }
        minX = Math.Max(0, minX - 4); minY = Math.Max(0, minY - 4);
        maxX = Math.Min(w - 1, maxX + 4); maxY = Math.Min(h - 1, maxY + 4);

        int outW = maxX - minX + 1, outH = maxY - minY + 1;
        Bitmap dst = new Bitmap(outW, outH, PixelFormat.Format32bppArgb);
        BitmapData dd = dst.LockBits(new Rectangle(0, 0, outW, outH), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        byte[] buf = new byte[dd.Stride * outH];
        for (int y = 0; y < outH; y++) {
            for (int x = 0; x < outW; x++) {
                int si = (minY + y) * w + (minX + x);
                int di = y * dd.Stride + x * 4;
                buf[di] = bArr[si]; buf[di + 1] = gArr[si]; buf[di + 2] = rArr[si]; buf[di + 3] = aArr[si];
            }
        }
        Marshal.Copy(buf, 0, dd.Scan0, buf.Length);
        dst.UnlockBits(dd);
        return dst;
    }

    public static void Run(string rawPath, string uiDir, string previewOut) {
        int sw, sh, st;
        byte[] src = Load24(rawPath, out sw, out sh, out st);

        List<UiCrop> crops = new List<UiCrop> {
            new UiCrop { Name = "btn_start",    X0 = 70,   Y0 = 40,  X1 = 798,  Y1 = 432 },
            new UiCrop { Name = "btn_online",   X0 = 838,  Y0 = 40,  X1 = 1356, Y1 = 432 },
            new UiCrop { Name = "btn_ai",       X0 = 1394, Y0 = 40,  X1 = 1914, Y1 = 432 },
            new UiCrop { Name = "btn_pause",    X0 = 86,   Y0 = 462, X1 = 668,  Y1 = 658 },
            new UiCrop { Name = "btn_resume",   X0 = 710,  Y0 = 462, X1 = 1290, Y1 = 658 },
            new UiCrop { Name = "btn_settings", X0 = 1328, Y0 = 462, X1 = 1912, Y1 = 658 },
            new UiCrop { Name = "btn_shop",     X0 = 86,   Y0 = 680, X1 = 668,  Y1 = 874 },
            new UiCrop { Name = "btn_rank",     X0 = 708,  Y0 = 680, X1 = 1292, Y1 = 874 },
            new UiCrop { Name = "btn_bag",      X0 = 1328, Y0 = 680, X1 = 1912, Y1 = 874 },
            new UiCrop { Name = "btn_back",     X0 = 86,   Y0 = 902, X1 = 600,  Y1 = 1090 },
            new UiCrop { Name = "btn_exit",     X0 = 622,  Y0 = 902, X1 = 1136, Y1 = 1090 },
            new UiCrop { Name = "icon_sound",   X0 = 1154, Y0 = 902, X1 = 1336, Y1 = 1090 },
            new UiCrop { Name = "icon_trophy",  X0 = 1348, Y0 = 902, X1 = 1528, Y1 = 1090 },
            new UiCrop { Name = "icon_help",    X0 = 1532, Y0 = 902, X1 = 1726, Y1 = 1090 },
            new UiCrop { Name = "icon_home",    X0 = 1728, Y0 = 902, X1 = 1920, Y1 = 1090 }
        };

        List<Bitmap> saved = new List<Bitmap>();
        foreach (UiCrop c in crops) {
            Bitmap b = SliceOne(src, sw, sh, st, c);
            string outPath = Path.Combine(uiDir, c.Name + ".png");
            b.Save(outPath, ImageFormat.Png);
            Console.WriteLine("Saved " + c.Name + ".png (" + b.Width + "x" + b.Height + ")");
            saved.Add(b);
        }

        // Build dark-background preview collage (3 cols x 5 rows)
        int pw = 1200, ph = 820;
        using (Bitmap col = new Bitmap(pw, ph, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(col)) {
                g.Clear(Color.FromArgb(255, 22, 28, 42));
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                using (Font f = new Font("Consolas", 11, FontStyle.Bold))
                using (Brush tb = new SolidBrush(Color.FromArgb(220, 220, 235, 255))) {
                    int cols = 3, cellW = pw / cols, cellH = ph / 5;
                    for (int i = 0; i < saved.Count; i++) {
                        int cx = (i % cols) * cellW;
                        int cy = (i / cols) * cellH;
                        Bitmap b = saved[i];
                        float scale = Math.Min((cellW - 28f) / b.Width, (cellH - 36f) / b.Height);
                        int dw = (int)Math.Round(b.Width * scale), dh = (int)Math.Round(b.Height * scale);
                        g.DrawImage(b, cx + (cellW - dw) / 2, cy + 20 + (cellH - 26 - dh) / 2, dw, dh);
                        g.DrawString(crops[i].Name + " (" + b.Width + "x" + b.Height + ")", f, tb, cx + 10, cy + 4);
                    }
                }
            }
            col.Save(previewOut, ImageFormat.Png);
        }
        foreach (Bitmap b in saved) b.Dispose();
        Console.WriteLine("Preview saved: " + previewOut);
    }
}
'@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing
[UiSlicer]::Run($RawPath, $UiDir, $PreviewOut)
