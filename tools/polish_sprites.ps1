$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$code = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public class SpritePolisher {
    public class Comp {
        public int Id;
        public int MinX, MaxX, MinY, MaxY, Area;
        public List<int> Pixels = new List<int>();
    }

    public static int PolishOuterHalo(string pngPath) {
        int changed = 0;
        byte[] buf;
        int w, h, stride;
        using (var src = new Bitmap(pngPath)) {
            w = src.Width; h = src.Height;
            using (var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                using (var g = Graphics.FromImage(bmp)) { g.DrawImage(src, 0, 0, w, h); }
                var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
                stride = data.Stride;
                buf = new byte[stride * h];
                Marshal.Copy(data.Scan0, buf, 0, buf.Length);

                byte[] outBuf = (byte[])buf.Clone();
                for (int y = 0; y < h; y++) {
                    for (int x = 0; x < w; x++) {
                        int i = y * stride + x * 4;
                        byte a = buf[i + 3];
                        if (a == 0) continue;

                        byte b = buf[i], gr = buf[i + 1], r = buf[i + 2];
                        int maxC = Math.Max(r, Math.Max(gr, b));
                        int minC = Math.Min(r, Math.Min(gr, b));
                        bool isPaleNeutral = (r > 190 && gr > 190 && b > 190 && (maxC - minC) < 34);
                        if (!isPaleNeutral) continue;

                        bool touchesTrans = false;
                        bool touchesDark = false;
                        for (int dy = -1; dy <= 1; dy++) {
                            int ny = y + dy;
                            if (ny < 0 || ny >= h) { touchesTrans = true; continue; }
                            for (int dx = -1; dx <= 1; dx++) {
                                if (dx == 0 && dy == 0) continue;
                                int nx = x + dx;
                                if (nx < 0 || nx >= w) { touchesTrans = true; continue; }
                                int ni = ny * stride + nx * 4;
                                byte na = buf[ni + 3];
                                if (na < 40) touchesTrans = true;
                                else if (na > 200) {
                                    int lum = (buf[ni + 2] * 3 + buf[ni + 1] * 6 + buf[ni]) / 10;
                                    if (lum < 95) touchesDark = true;
                                }
                            }
                        }

                        if (!touchesTrans) continue;

                        if (a < 130) {
                            outBuf[i + 3] = 0;
                            changed++;
                        } else if (a < 230 && touchesDark) {
                            outBuf[i] = 36; outBuf[i + 1] = 28; outBuf[i + 2] = 26;
                            changed++;
                        } else if (a < 210) {
                            outBuf[i] = (byte)(b * 0.65);
                            outBuf[i + 1] = (byte)(gr * 0.65);
                            outBuf[i + 2] = (byte)(r * 0.65);
                            changed++;
                        } else if (touchesDark) {
                            // Outer pale white 1px fringe right on black contour
                            outBuf[i] = 38; outBuf[i + 1] = 30; outBuf[i + 2] = 28;
                            changed++;
                        }
                    }
                }

                if (changed > 0) {
                    Marshal.Copy(outBuf, 0, data.Scan0, outBuf.Length);
                }
                bmp.UnlockBits(data);
                if (changed > 0) {
                    bmp.Save(pngPath + ".tmp", ImageFormat.Png);
                }
            }
        }
        if (changed > 0) {
            System.IO.File.Delete(pngPath);
            System.IO.File.Move(pngPath + ".tmp", pngPath);
        }
        return changed;
    }

    public static List<Comp> FindComponents(string pngPath, int alphaThresh) {
        var comps = new List<Comp>();
        using (var src = new Bitmap(pngPath)) {
            int w = src.Width, h = src.Height;
            using (var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                using (var g = Graphics.FromImage(bmp)) { g.DrawImage(src, 0, 0, w, h); }
                var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                int stride = data.Stride;
                byte[] buf = new byte[stride * h];
                Marshal.Copy(data.Scan0, buf, 0, buf.Length);
                bmp.UnlockBits(data);

                int[] visited = new int[w * h];
                int[] q = new int[w * h];
                int nextId = 1;
                for (int y = 0; y < h; y++) {
                    for (int x = 0; x < w; x++) {
                        int idx = y * w + x;
                        if (visited[idx] != 0) continue;
                        if (buf[y * stride + x * 4 + 3] <= alphaThresh) continue;

                        var c = new Comp { Id = nextId++, MinX = x, MaxX = x, MinY = y, MaxY = y, Area = 0 };
                        int head = 0, tail = 0;
                        q[tail++] = idx; visited[idx] = c.Id;
                        while (head < tail) {
                            int cur = q[head++];
                            int cy = cur / w, cx = cur % w;
                            c.Pixels.Add(cur);
                            c.Area++;
                            if (cx < c.MinX) c.MinX = cx;
                            if (cx > c.MaxX) c.MaxX = cx;
                            if (cy < c.MinY) c.MinY = cy;
                            if (cy > c.MaxY) c.MaxY = cy;
                            for (int dy = -1; dy <= 1; dy++) {
                                int ny = cy + dy; if (ny < 0 || ny >= h) continue;
                                for (int dx = -1; dx <= 1; dx++) {
                                    int nx = cx + dx; if (nx < 0 || nx >= w) continue;
                                    int nidx = ny * w + nx;
                                    if (visited[nidx] != 0) continue;
                                    if (buf[ny * stride + nx * 4 + 3] > alphaThresh) {
                                        visited[nidx] = c.Id;
                                        q[tail++] = nidx;
                                    }
                                }
                            }
                        }
                        comps.Add(c);
                    }
                }
            }
        }
        return comps;
    }

    public static int EraseComponents(string pngPath, int minXRule, int maxAreaRule, int maxMinYRule) {
        var comps = FindComponents(pngPath, 10);
        var toErase = new HashSet<int>();
        foreach (var c in comps) {
            if (c.MinX >= minXRule && c.Area <= maxAreaRule && c.MinY >= maxMinYRule) {
                Console.WriteLine("  Erase comp id=" + c.Id + " area=" + c.Area + " bbox=[" + c.MinX + ".." + c.MaxX + ", " + c.MinY + ".." + c.MaxY + "]");
                foreach (var p in c.Pixels) toErase.Add(p);
            }
        }
        if (toErase.Count == 0) return 0;

        using (var src = new Bitmap(pngPath)) {
            int w = src.Width, h = src.Height;
            using (var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                using (var g = Graphics.FromImage(bmp)) { g.DrawImage(src, 0, 0, w, h); }
                var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
                int stride = data.Stride;
                byte[] buf = new byte[stride * h];
                Marshal.Copy(data.Scan0, buf, 0, buf.Length);
                foreach (int idx in toErase) {
                    int y = idx / w, x = idx % w;
                    int bi = y * stride + x * 4;
                    buf[bi] = 0; buf[bi + 1] = 0; buf[bi + 2] = 0; buf[bi + 3] = 0;
                }
                Marshal.Copy(buf, 0, data.Scan0, buf.Length);
                bmp.UnlockBits(data);
                bmp.Save(pngPath + ".tmp", ImageFormat.Png);
            }
        }
        System.IO.File.Delete(pngPath);
        System.IO.File.Move(pngPath + ".tmp", pngPath);
        return toErase.Count;
    }

    public static int EraseRegionPale(string pngPath, int xMin, int yMin, int xMax, int yMax) {
        int erased = 0;
        using (var src = new Bitmap(pngPath)) {
            int w = src.Width, h = src.Height;
            using (var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                using (var g = Graphics.FromImage(bmp)) { g.DrawImage(src, 0, 0, w, h); }
                var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
                int stride = data.Stride;
                byte[] buf = new byte[stride * h];
                Marshal.Copy(data.Scan0, buf, 0, buf.Length);
                for (int y = Math.Max(0, yMin); y <= Math.Min(h - 1, yMax); y++) {
                    for (int x = Math.Max(0, xMin); x <= Math.Min(w - 1, xMax); x++) {
                        int i = y * stride + x * 4;
                        if (buf[i + 3] == 0) continue;
                        byte b = buf[i], gr = buf[i + 1], r = buf[i + 2];
                        int maxC = Math.Max(r, Math.Max(gr, b));
                        int minC = Math.Min(r, Math.Min(gr, b));
                        if (r > 180 && gr > 180 && b > 180 && (maxC - minC) < 35) {
                            buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
                            erased++;
                        }
                    }
                }
                Marshal.Copy(buf, 0, data.Scan0, buf.Length);
                bmp.UnlockBits(data);
                if (erased > 0) bmp.Save(pngPath + ".tmp", ImageFormat.Png);
            }
        }
        if (erased > 0) {
            System.IO.File.Delete(pngPath);
            System.IO.File.Move(pngPath + ".tmp", pngPath);
        }
        return erased;
    }

    public static void BuildPreview(string sheetPath, string outPath, int cellW, int cellH, int cols, int rows) {
        int tw = 300, th = 188;
        using (var sheet = new Bitmap(sheetPath))
        using (var preview = new Bitmap(cols * tw, rows * th, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(preview))
        using (var bg = new SolidBrush(Color.FromArgb(255, 22, 29, 44)))
        using (var border = new Pen(Color.FromArgb(90, 120, 150, 195), 1))
        using (var groundPen = new Pen(Color.FromArgb(140, 239, 68, 68), 1))
        using (var font = new Font("Consolas", 10, FontStyle.Bold))
        using (var txtBrush = new SolidBrush(Color.FromArgb(230, 240, 250))) {
            g.FillRectangle(bg, 0, 0, preview.Width, preview.Height);
            g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    int dx = c * tw, dy = r * th;
                    g.DrawImage(sheet, new Rectangle(dx, dy, tw, th), new Rectangle(c * cellW, r * cellH, cellW, cellH), GraphicsUnit.Pixel);
                    g.DrawRectangle(border, dx, dy, tw - 1, th - 1);
                    int gy = dy + (int)(290.0 / cellH * th);
                    g.DrawLine(groundPen, dx, gy, dx + tw, gy);
                    g.DrawString("R" + r + " F" + c, font, txtBrush, dx + 5, dy + 4);
                }
            }
            preview.Save(outPath, ImageFormat.Png);
        }
    }
}
"@

Add-Type -TypeDefinition $code -ReferencedAssemblies 'System.Drawing'

$root = 'd:\ĐẠI CHIẾN MEME\assets\characters'
$artDir = 'C:\Users\tuananh.mai\.gemini\antigravity\brain\f544e777-801c-495e-b267-b88c642dd28c'

# 1. Inspect & fix targeted frame artifacts
Write-Host "=== TARGETED FIXES ==="

# Pepe R9 F4: replace backwards turn with forward-facing punch_02
$pepeP2 = Join-Path $root 'pepe\frames\punch\punch_02.png'
$pepeP4 = Join-Path $root 'pepe\frames\punch\punch_04.png'
Copy-Item -Force -LiteralPath $pepeP2 -Destination $pepeP4
Write-Host "Pepe punch_04.png replaced with forward-facing punch_02.png"

# Pepe R8 F5: clear white sliver near bottom-right foot
$pepeUlt5 = Join-Path $root 'pepe\frames\skill4_rage_beam\skill4_rage_beam_05.png'
$pepeFootErased = [SpritePolisher]::EraseRegionPale($pepeUlt5, 165, 255, 230, 315)
Write-Host "Pepe skill4_05.png pale foot sliver pixels erased: $pepeFootErased"

# Doge R5 F5: inspect components and remove detached floating baseball bat on right side
$dogeS1_5 = Join-Path $root 'doge\frames\skill1\skill1_05.png'
Write-Host "Doge skill1_05.png components:"
foreach ($cp in [SpritePolisher]::FindComponents($dogeS1_5, 10)) {
    Write-Host ("  id={0} area={1} bbox=[{2}..{3}, {4}..{5}]" -f $cp.Id, $cp.Area, $cp.MinX, $cp.MaxX, $cp.MinY, $cp.MaxY)
}
$dogeBatErased = [SpritePolisher]::EraseComponents($dogeS1_5, 225, 4000, 0)
Write-Host "Doge skill1_05.png floating bat pixels erased: $dogeBatErased"

# Panda R5 F0: inspect components and remove floating white arrow on right of raised hand
$pandaS1_0 = Join-Path $root 'panda\frames\skill1\skill1_00.png'
Write-Host "Panda skill1_00.png components:"
foreach ($cp in [SpritePolisher]::FindComponents($pandaS1_0, 10)) {
    Write-Host ("  id={0} area={1} bbox=[{2}..{3}, {4}..{5}]" -f $cp.Id, $cp.Area, $cp.MinX, $cp.MaxX, $cp.MinY, $cp.MaxY)
}
$pandaArrErased = [SpritePolisher]::EraseComponents($pandaS1_0, 200, 600, 0)
Write-Host "Panda skill1_00.png floating arrow pixels erased: $pandaArrErased"

# 2. Safe outer white-fringe polish + repack spritesheet for all 5 characters
$chars = @('pepe', 'bean', 'panda', 'flork', 'doge')
foreach ($cid in $chars) {
    $cDir = Join-Path $root $cid
    $jsonPath = Join-Path $cDir ($cid + '_spritesheet.json')
    $sheetPath = Join-Path $cDir ($cid + '_spritesheet.png')
    $meta = Get-Content -LiteralPath $jsonPath -Raw -Encoding UTF8 | ConvertFrom-Json

    $totalHalo = 0
    $pngs = Get-ChildItem -LiteralPath (Join-Path $cDir 'frames') -Recurse -Filter '*.png'
    foreach ($png in $pngs) {
        $totalHalo += [SpritePolisher]::PolishOuterHalo($png.FullName)
    }

    # Repack using exact JSON coordinates
    $sheet = New-Object System.Drawing.Bitmap($meta.sheetWidth, $meta.sheetHeight, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($sheet)
    $g.Clear([System.Drawing.Color]::Transparent)
    $packed = 0
    foreach ($prop in $meta.animations.PSObject.Properties) {
        $animName = $prop.Name
        $animObj = $prop.Value
        for ($i = 0; $i -lt $animObj.frames.Count; $i++) {
            $fr = $animObj.frames[$i]
            $fname = "{0}_{1:D2}.png" -f $animName, $i
            $fpath = Join-Path (Join-Path (Join-Path $cDir 'frames') $animName) $fname
            if (Test-Path -LiteralPath $fpath) {
                $fImg = [System.Drawing.Bitmap]::FromFile($fpath)
                $g.DrawImage($fImg, [int]$fr.x, [int]$fr.y, [int]$fr.w, [int]$fr.h)
                $fImg.Dispose()
                $packed++
            } else {
                Write-Host "WARNING missing frame: $fpath"
            }
        }
    }
    $g.Dispose()
    $tmpSheet = $sheetPath + '.tmp'
    $sheet.Save($tmpSheet, [System.Drawing.Imaging.ImageFormat]::Png)
    $sheet.Dispose()
    Remove-Item -Force -LiteralPath $sheetPath
    Move-Item -Force -LiteralPath $tmpSheet -Destination $sheetPath

    Write-Host ("PACKED {0}: frames={1} haloPolished={2} size={3}x{4}" -f $cid, $packed, $totalHalo, $meta.sheetWidth, $meta.sheetHeight)

    # Regenerate previews for pepe, doge, panda
    if ($cid -in @('pepe', 'doge', 'panda')) {
        $prevOut = Join-Path $artDir ($cid + '_spritesheet_preview.png')
        [SpritePolisher]::BuildPreview($sheetPath, $prevOut, $meta.cellWidth, $meta.cellHeight, $meta.columns, $meta.rows)
        Write-Host "  Preview updated: $prevOut"
    }
}
Write-Host "DONE POLISHING ALL 5 CHARACTERS!"
