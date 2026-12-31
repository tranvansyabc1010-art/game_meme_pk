$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$cs = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public class SpeckCleaner {
  public struct TargetRule {
    public string Anim;
    public int FrameIdx;
    public int MaxPx;
    public int MinCx;
    public int MaxCx;
    public int MinCy;
    public int MaxCy;
  }

  public static int CleanSheet(string pngPath, int[] rects, string[] anims, int[] frameIdxs, TargetRule[] rules) {
    int removedTotal = 0;
    string tmpPath = pngPath + ".tmp.png";
    using (var bmp = new Bitmap(pngPath)) {
      var rectAll = new Rectangle(0, 0, bmp.Width, bmp.Height);
      var data = bmp.LockBits(rectAll, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
      int stride = data.Stride;
      byte[] buf = new byte[stride * bmp.Height];
      Marshal.Copy(data.Scan0, buf, 0, buf.Length);

      for (int i = 0; i < anims.Length; i++) {
        int fx = rects[i * 4], fy = rects[i * 4 + 1], fw = rects[i * 4 + 2], fh = rects[i * 4 + 3];
        int totalCells = fw * fh;
        bool[] occ = new bool[totalCells];
        for (int y = 0; y < fh; y++) {
          int rowOff = (fy + y) * stride + fx * 4;
          for (int x = 0; x < fw; x++) {
            if (buf[rowOff + x * 4 + 3] > 20) occ[y * fw + x] = true;
          }
        }

        int[] compId = new int[totalCells];
        var sizes = new List<int>();
        var minXs = new List<int>();
        var maxXs = new List<int>();
        var minYs = new List<int>();
        var maxYs = new List<int>();
        var sumXs = new List<long>();
        var sumYs = new List<long>();
        sizes.Add(0); minXs.Add(0); maxXs.Add(0); minYs.Add(0); maxYs.Add(0); sumXs.Add(0); sumYs.Add(0); // 1-based

        int[] q = new int[totalCells];
        int nextId = 0;
        int mainId = -1;
        int mainSize = -1;

        for (int p = 0; p < totalCells; p++) {
          if (!occ[p] || compId[p] != 0) continue;
          nextId++;
          int h = 0, t = 0;
          q[t++] = p;
          compId[p] = nextId;
          int mx = fw, Mx = -1, my = fh, My = -1;
          long sx = 0, sy = 0;
          while (h < t) {
            int cur = q[h++];
            int cx = cur % fw, cy = cur / fw;
            sx += cx; sy += cy;
            if (cx < mx) mx = cx; if (cx > Mx) Mx = cx;
            if (cy < my) my = cy; if (cy > My) My = cy;
            for (int dy = -1; dy <= 1; dy++) {
              int ny = cy + dy; if (ny < 0 || ny >= fh) continue;
              for (int dx = -1; dx <= 1; dx++) {
                int nx = cx + dx; if (nx < 0 || nx >= fw) continue;
                int np = ny * fw + nx;
                if (occ[np] && compId[np] == 0) {
                  compId[np] = nextId;
                  q[t++] = np;
                }
              }
            }
          }
          sizes.Add(t); minXs.Add(mx); maxXs.Add(Mx); minYs.Add(my); maxYs.Add(My); sumXs.Add(sx); sumYs.Add(sy);
          if (t > mainSize) { mainSize = t; mainId = nextId; }
        }

        if (mainId <= 0 || nextId <= 1) continue;
        bool[] erase = new bool[nextId + 1];
        int mMinX = minXs[mainId], mMaxX = maxXs[mainId], mMinY = minYs[mainId], mMaxY = maxYs[mainId];

        for (int cid = 1; cid <= nextId; cid++) {
          if (cid == mainId) continue;
          int sz = sizes[cid];
          int centX = (int)(sumXs[cid] / sz);
          int centY = (int)(sumYs[cid] / sz);

          // 1) Targeted confirmed stray component rules
          for (int r = 0; r < rules.Length; r++) {
            var rl = rules[r];
            if (anims[i] == rl.Anim && frameIdxs[i] == rl.FrameIdx) {
              if (sz <= rl.MaxPx && centX >= rl.MinCx && centX <= rl.MaxCx && centY >= rl.MinCy && centY <= rl.MaxCy) {
                erase[cid] = true;
              }
            }
          }

          // 2) Global micro-speck sweep: <= 8px and >= 12px away from main body bbox
          if (!erase[cid] && sz <= 8) {
            int distX = Math.Max(0, Math.Max(mMinX - maxXs[cid], minXs[cid] - mMaxX));
            int distY = Math.Max(0, Math.Max(mMinY - maxYs[cid], minYs[cid] - mMaxY));
            if (distX >= 12 || distY >= 12) {
              erase[cid] = true;
            }
          }
        }

        int frameRemoved = 0;
        for (int cid = 1; cid <= nextId; cid++) if (erase[cid]) frameRemoved++;
        if (frameRemoved == 0) continue;
        removedTotal += frameRemoved;

        for (int y = 0; y < fh; y++) {
          int rowOff = (fy + y) * stride + fx * 4;
          int cellRow = y * fw;
          for (int x = 0; x < fw; x++) {
            int cid = compId[cellRow + x];
            if (cid > 0 && erase[cid]) {
              int off = rowOff + x * 4;
              buf[off] = 0; buf[off + 1] = 0; buf[off + 2] = 0; buf[off + 3] = 0;
            }
          }
        }
      }

      Marshal.Copy(buf, 0, data.Scan0, buf.Length);
      bmp.UnlockBits(data);
      bmp.Save(tmpPath, ImageFormat.Png);
    }
    System.IO.File.Delete(pngPath);
    System.IO.File.Move(tmpPath, pngPath);
    return removedTotal;
  }
}
"@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing

$ruleMap = @{
  bean = @(
    @{ Anim = 'block'; FrameIdx = 0; MaxPx = 400; MinCx = 220; MaxCx = 265; MinCy = 175; MaxCy = 220 }
  )
  carrot = @(
    @{ Anim = 'punch'; FrameIdx = 5; MaxPx = 200; MinCx = 28; MaxCx = 70; MinCy = 168; MaxCy = 215 }
  )
  lizard = @(
    @{ Anim = 'punch'; FrameIdx = 2; MaxPx = 220; MinCx = 312; MaxCx = 360; MinCy = 175; MaxCy = 225 },
    @{ Anim = 'skill3'; FrameIdx = 1; MaxPx = 50; MinCx = 320; MaxCx = 352; MinCy = 165; MaxCy = 195 }
  )
  stork = @(
    @{ Anim = 'skill3'; FrameIdx = 1; MaxPx = 80; MinCx = 38; MaxCx = 66; MinCy = 218; MaxCy = 260 }
  )
}

$rootDir = Split-Path -Parent $PSScriptRoot
$chars = @('pepe','bean','panda','flork','doge','duck','stork','carrot','lizard','beluga')
$grandTotal = 0
foreach ($c in $chars) {
  $jsonPath = Join-Path $rootDir "assets\characters\$c\${c}_spritesheet.json"
  $pngPath  = Join-Path $rootDir "assets\characters\$c\${c}_spritesheet.png"
  $meta = Get-Content -Raw -Encoding UTF8 $jsonPath | ConvertFrom-Json
  $rects = New-Object System.Collections.Generic.List[int]
  $anims = New-Object System.Collections.Generic.List[string]
  $fidxs = New-Object System.Collections.Generic.List[int]
  foreach ($prop in $meta.animations.PSObject.Properties) {
    $frames = $prop.Value.frames
    for ($fi = 0; $fi -lt $frames.Count; $fi++) {
      $fr = $frames[$fi]
      $rects.Add([int]$fr.x); $rects.Add([int]$fr.y); $rects.Add([int]$fr.w); $rects.Add([int]$fr.h)
      $anims.Add($prop.Name)
      $fidxs.Add($fi)
    }
  }
  $rules = New-Object System.Collections.Generic.List[SpeckCleaner+TargetRule]
  if ($ruleMap.ContainsKey($c)) {
    foreach ($r in $ruleMap[$c]) {
      $tr = New-Object SpeckCleaner+TargetRule
      $tr.Anim = $r.Anim; $tr.FrameIdx = $r.FrameIdx; $tr.MaxPx = $r.MaxPx
      $tr.MinCx = $r.MinCx; $tr.MaxCx = $r.MaxCx; $tr.MinCy = $r.MinCy; $tr.MaxCy = $r.MaxCy
      $rules.Add($tr)
    }
  }
  $removed = [SpeckCleaner]::CleanSheet($pngPath, $rects.ToArray(), $anims.ToArray(), $fidxs.ToArray(), $rules.ToArray())
  $grandTotal += $removed
  Write-Host "$c : removed $removed stray component(s)"
}
Write-Host "TOTAL REMOVED: $grandTotal"
