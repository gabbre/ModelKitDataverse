package com.gabbre.mknative

/** Stesso algoritmo di trimWhite() del sito: toglie i bordi quasi bianchi della scatola. */
object WhiteTrim {
  class Box(val left: Int, val top: Int, val width: Int, val height: Int)

  fun find(px: IntArray, w: Int, h: Int): Box? {
    if (w == 0 || h == 0) return null
    fun white(x: Int, y: Int): Boolean {
      val c = px[y * w + x]
      val r = (c shr 16) and 255
      val g = (c shr 8) and 255
      val b = c and 255
      return r * 299 + g * 587 + b * 114 >= 215 * 1000
    }
    fun rowBlank(y: Int) = (0 until w).count { white(it, y) } >= w * .93
    fun colBlank(x: Int, t: Int, b: Int) = (t..b).count { white(x, it) } >= (b - t + 1) * .93

    var t = 0
    var b = h - 1
    var l = 0
    var r = w - 1
    val mh = (h * .12).toInt()
    val mw = (w * .12).toInt()
    while (t < b && t < mh && rowBlank(t)) t++
    while (b > t && h - 1 - b < mh && rowBlank(b)) b--
    while (l < r && l < mw && colBlank(l, t, b)) l++
    while (r > l && w - 1 - r < mw && colBlank(r, t, b)) r--
    if (t == 0 && b == h - 1 && l == 0 && r == w - 1) return null
    if (t > 0) t += 2
    if (b < h - 1) b -= 2
    if (l > 0) l += 2
    if (r < w - 1) r -= 2
    if (b - t < 20 || r - l < 20) return null
    return Box(l, t, r - l + 1, b - t + 1)
  }
}
