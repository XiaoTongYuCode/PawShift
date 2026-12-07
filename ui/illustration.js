;(() => {
  const { cats } = PawSkins
  const ink = '#413b37'
  const elonFrontalData = {
    head: "M-72.4 -100L-71.1 -100L-71.1 -99.3L-67.1 -99.3L-67.1 -98.7L-65.8 -98.7L-65.8 -98L-64.5 -98L-64.5 -97.4L-63.8 -97.4L-63.8 -96.7L-63.2 -96.7L-63.2 -96.1L-61.8 -96.1L-61.8 -95.4L-61.2 -95.4L-61.2 -94.7L-59.9 -94.7L-59.9 -94.1L-59.2 -94.1L-59.2 -93.4L-58.6 -93.4L-58.6 -92.8L-57.2 -92.8L-57.2 -92.1L-56.6 -92.1L-56.6 -91.4L-55.3 -91.4L-55.3 -90.8L-53.9 -90.8L-53.9 -90.1L-53.3 -90.1L-53.3 -89.5L-52.6 -89.5L-52.6 -88.8L-52 -88.8L-52 -88.2L-50.7 -88.2L-50.7 -87.5L-50 -87.5L-50 -86.8L-48.7 -86.8L-48.7 -86.2L-48 -86.2L-48 -85.5L-47.4 -85.5L-47.4 -84.9L-46.1 -84.9L-46.1 -84.2L-44.7 -84.2L-44.7 -83.6L-42.1 -83.6L-42.1 -84.2L-40.1 -84.2L-40.1 -84.9L-38.2 -84.9L-38.2 -85.5L-36.2 -85.5L-36.2 -86.2L-34.2 -86.2L-34.2 -86.8L-31.6 -86.8L-31.6 -87.5L-27.6 -87.5L-27.6 -88.2L-25 -88.2L-25 -88.8L-23.7 -88.8L-23.7 -89.5L-23 -89.5L-23 -90.8L-23.7 -90.8L-23.7 -92.1L-21.1 -92.1L-21.1 -92.8L-15.8 -92.8L-15.8 -93.4L-12.5 -93.4L-12.5 -94.1L-9.2 -94.1L-9.2 -94.7L-5.3 -94.7L-5.3 -95.4L-1.3 -95.4L-1.3 -96.1L5.3 -96.1L5.3 -95.4L9.2 -95.4L9.2 -94.7L11.8 -94.7L11.8 -95.4L11.2 -95.4L11.2 -97.4L12.5 -97.4L12.5 -98L16.4 -98L16.4 -97.4L18.4 -97.4L18.4 -96.7L19.1 -96.7L19.1 -96.1L21.1 -96.1L21.1 -95.4L23 -95.4L23 -94.7L24.3 -94.7L24.3 -94.1L25 -94.1L25 -93.4L25.7 -93.4L25.7 -92.8L27 -92.8L27 -92.1L27.6 -92.1L27.6 -91.4L28.9 -91.4L28.9 -90.8L30.3 -90.8L30.3 -90.1L30.9 -90.1L30.9 -89.5L31.6 -89.5L31.6 -88.8L32.9 -88.8L32.9 -88.2L33.6 -88.2L33.6 -87.5L34.9 -87.5L34.9 -86.8L35.5 -86.8L35.5 -86.2L36.2 -86.2L36.2 -85.5L37.5 -85.5L37.5 -84.9L38.2 -84.9L38.2 -84.2L38.8 -84.2L38.8 -83.6L39.5 -83.6L39.5 -82.2L40.1 -82.2L40.1 -81.6L40.8 -81.6L40.8 -80.9L41.4 -80.9L41.4 -80.3L43.4 -80.3L43.4 -80.9L44.1 -80.9L44.1 -81.6L44.7 -81.6L44.7 -82.2L45.4 -82.2L45.4 -82.9L46.1 -82.9L46.1 -83.6L46.7 -83.6L46.7 -84.2L48 -84.2L48 -84.9L48.7 -84.9L48.7 -85.5L50 -85.5L50 -86.8L51.3 -86.8L51.3 -87.5L52.6 -87.5L52.6 -88.2L53.3 -88.2L53.3 -88.8L53.9 -88.8L53.9 -89.5L54.6 -89.5L54.6 -90.1L55.9 -90.1L55.9 -90.8L56.6 -90.8L56.6 -91.4L57.2 -91.4L57.2 -92.1L58.6 -92.1L58.6 -92.8L59.2 -92.8L59.2 -93.4L59.9 -93.4L59.9 -94.1L61.2 -94.1L61.2 -94.7L61.8 -94.7L61.8 -95.4L63.2 -95.4L63.2 -96.1L63.8 -96.1L63.8 -96.7L64.5 -96.7L64.5 -97.4L65.8 -97.4L65.8 -98L67.1 -98L67.1 -98.7L69.1 -98.7L69.1 -99.3L75 -99.3L75 -98.7L75.7 -98.7L75.7 -98L76.3 -98L76.3 -94.7L77 -94.7L77 -91.4L77.6 -91.4L77.6 -88.8L78.3 -88.8L78.3 -68.4L77.6 -68.4L77.6 -64.5L77 -64.5L77 -61.2L76.3 -61.2L76.3 -57.2L75.7 -57.2L75.7 -53.3L75 -53.3L75 -48L75.7 -48L75.7 -46.7L76.3 -46.7L76.3 -45.4L77 -45.4L77 -43.4L77.6 -43.4L77.6 -42.1L78.3 -42.1L78.3 -40.1L78.9 -40.1L78.9 -35.5L75.7 -35.5L75.7 -34.9L76.3 -34.9L76.3 -24.3L75.7 -24.3L75.7 -17.1L75 -17.1L75 -9.2L73.7 -9.2L73.7 -7.9L74.3 -7.9L74.3 -7.2L75 -7.2L75 -6.6L74.3 -6.6L74.3 -4.6L73.7 -4.6L73.7 -5.9L73 -5.9L73 -2L72.4 -2L72.4 0.7L71.7 0.7L71.7 5.9L71.1 5.9L71.1 27L70.4 27L70.4 27.6L71.1 27.6L71.1 32.9L69.7 32.9L69.7 33.6L69.1 33.6L69.1 38.8L68.4 38.8L68.4 40.8L67.8 40.8L67.8 42.8L67.1 42.8L67.1 44.7L66.4 44.7L66.4 46.1L65.8 46.1L65.8 47.4L65.1 47.4L65.1 48L64.5 48L64.5 48.7L63.8 48.7L63.8 49.3L63.2 49.3L63.2 50L62.5 50L62.5 50.7L61.8 50.7L61.8 51.3L61.2 51.3L61.2 52L59.9 52L59.9 52.6L59.2 52.6L59.2 53.3L57.9 53.3L57.9 53.9L57.2 53.9L57.2 54.6L55.9 54.6L55.9 55.3L54.6 55.3L54.6 55.9L53.9 55.9L53.9 56.6L52 56.6L52 57.2L50.7 57.2L50.7 57.9L50 57.9L50 58.6L48.7 58.6L48.7 59.2L46.1 59.2L46.1 59.9L44.1 59.9L44.1 60.5L42.1 60.5L42.1 61.2L40.8 61.2L40.8 61.8L39.5 61.8L39.5 62.5L36.8 62.5L36.8 63.2L34.2 63.2L34.2 63.8L32.2 63.8L32.2 64.5L29.6 64.5L29.6 65.1L28.9 65.1L28.9 65.8L27 65.8L27 66.4L25 66.4L25 67.1L23 67.1L23 67.8L21.1 67.8L21.1 68.4L20.4 68.4L20.4 69.1L19.1 69.1L19.1 69.7L16.4 69.7L16.4 70.4L13.8 70.4L13.8 71.1L9.2 71.1L9.2 71.7L-7.2 71.7L-7.2 71.1L-13.2 71.1L-13.2 70.4L-15.8 70.4L-15.8 69.7L-18.4 69.7L-18.4 69.1L-19.7 69.1L-19.7 68.4L-20.4 68.4L-20.4 67.8L-22.4 67.8L-22.4 67.1L-24.3 67.1L-24.3 66.4L-26.3 66.4L-26.3 65.8L-28.3 65.8L-28.3 65.1L-28.9 65.1L-28.9 64.5L-30.9 64.5L-30.9 63.8L-33.6 63.8L-33.6 63.2L-35.5 63.2L-35.5 62.5L-38.2 62.5L-38.2 61.8L-40.1 61.8L-40.1 61.2L-41.4 61.2L-41.4 60.5L-44.1 60.5L-44.1 59.9L-46.1 59.9L-46.1 59.2L-48 59.2L-48 58.6L-50 58.6L-50 57.9L-50.7 57.9L-50.7 57.2L-52 57.2L-52 56.6L-53.9 56.6L-53.9 55.9L-54.6 55.9L-54.6 55.3L-55.9 55.3L-55.9 54.6L-56.6 54.6L-56.6 53.9L-57.2 53.9L-57.2 53.3L-58.6 53.3L-58.6 52.6L-59.9 52.6L-59.9 52L-60.5 52L-60.5 51.3L-61.2 51.3L-61.2 50.7L-61.8 50.7L-61.8 50L-62.5 50L-62.5 49.3L-63.2 49.3L-63.2 48.7L-63.8 48.7L-63.8 48L-64.5 48L-64.5 46.7L-65.1 46.7L-65.1 46.1L-65.8 46.1L-65.8 45.4L-66.4 45.4L-66.4 43.4L-67.1 43.4L-67.1 40.8L-67.8 40.8L-67.8 38.2L-68.4 38.2L-68.4 34.9L-69.1 34.9L-69.1 32.2L-70.4 32.2L-70.4 28.3L-69.7 28.3L-69.7 25.7L-70.4 25.7L-70.4 25L-69.7 25L-69.7 24.3L-70.4 24.3L-70.4 5.9L-71.1 5.9L-71.1 4.6L-71.7 4.6L-71.7 3.9L-71.1 3.9L-71.1 3.3L-71.7 3.3L-71.7 -2.6L-72.4 -2.6L-72.4 -5.3L-73 -5.3L-73 -8.6L-73.7 -8.6L-73.7 -11.2L-74.3 -11.2L-74.3 -12.5L-75 -12.5L-75 -17.8L-75.7 -17.8L-75.7 -22.4L-76.3 -22.4L-76.3 -35.5L-78.3 -35.5L-78.3 -36.2L-78.9 -36.2L-78.9 -40.1L-78.3 -40.1L-78.3 -42.8L-77.6 -42.8L-77.6 -44.1L-77 -44.1L-77 -45.4L-76.3 -45.4L-76.3 -46.7L-75.7 -46.7L-75.7 -48L-75 -48L-75 -49.3L-74.3 -49.3L-74.3 -50L-75 -50L-75 -51.3L-74.3 -51.3L-74.3 -52.6L-75 -52.6L-75 -57.2L-75.7 -57.2L-75.7 -61.2L-76.3 -61.2L-76.3 -68.4L-77 -68.4L-77 -78.3L-77.6 -78.3L-77.6 -78.9L-77 -78.9L-77 -88.2L-76.3 -88.2L-76.3 -94.1L-75.7 -94.1L-75.7 -97.4L-75 -97.4L-75 -98.7L-74.3 -98.7L-74.3 -99.3L-72.4 -99.3Z",
    hair: "M14 -96.5L16.4 -96.7L18.9 -95.9L25.5 -92.6L36 -85.3L41 -79.8L43.9 -78.7L44.3 -77.2L46.5 -74.2L47.6 -69.9L49.8 -68.9L50 -65.8L49.4 -63.8L50.2 -62.7L55.9 -61.8L63 -59.7L65.6 -58.4L70.6 -52.8L73.5 -52.4L73.7 -49.4L76.8 -43.2L77.6 -38.8L77.4 -37.7L75 -37.5L74.4 -36.8L75 -34.9L75 -21.7L74.4 -20.4L73.7 -10.6L71.5 -1.5L69.1 -1.3L68.4 -2L69 -6.6L67.7 -16.4L63 -26.1L60.1 -30.4L59.2 -32.9L58.5 -40.8L57.1 -45.2L51.8 -52.5L43.9 -58.4L38.8 -60.5L27.6 -62.5L23.7 -62.5L7.2 -58.6L-3.3 -58.6L-16.5 -61.8L-26.3 -61.8L-36.3 -50.2L-41 -46.2L-43.9 -46.3L-44.1 -48L-40.2 -57.3L-40.8 -59.2L-51.1 -52.4L-56.4 -47.2L-59.2 -41.4L-59.2 -36.2L-60.7 -28.5L-64.9 -21.5L-67.7 -15.1L-68.4 -4.6L-69.1 -4L-71.5 -4.2L-73.7 -12.5L-75 -21.1L-75 -27.6L-75.7 -29.6L-75 -35.5L-77.4 -36.4L-77.4 -41.3L-73.9 -48.9L-73.5 -52.4L-70.6 -52.8L-67.6 -57.1L-55.4 -68.6L-54.8 -69.2L-55.1 -72.8L-52.2 -74.6L-51.8 -76.8L-46.6 -79.4L-45.8 -82L-42.9 -82.4L-32.9 -86.2L-21.1 -88.2L-19.7 -92.1L-11.2 -92.8L-2 -94.7L5.9 -94.7L13.8 -92.8L14.3 -93.3Z",
    lEarPink: "M-72.2 -96.5L-69.9 -95.9L-66.6 -93.2L-52.8 -75.5L-52.8 -74.6L-56.4 -72.8L-57 -71.6L-55.5 -69.2L-62.3 -63L-67.6 -57.7L-70.2 -53.8L-71.1 -53.3L-71.7 -54L-74.3 -73L-74.3 -83.5Z",
    rEarPink: "M71.2 -96.5L72.8 -96.5L73.7 -94.1L75.7 -80.3L75 -68.4L72.3 -55.3L71.2 -52.8L65.6 -59L61.7 -60.3L49.6 -63.7L52.2 -70.9L61.4 -86Z",
    whiskers: ["M88.2 8.6L89.5 8.6L89.5 9.2L90.8 9.2L90.8 11.2L90.1 11.2L90.1 11.8L88.8 11.8L88.8 12.5L84.2 12.5L84.2 13.2L78.3 13.2L78.3 13.8L71.1 13.8L71.1 14.5L65.8 14.5L65.8 15.1L65.1 15.1L62.5 15.1L62.5 13.2L63.2 13.2L63.2 12.5L67.8 12.5L67.8 11.8L73 11.8L73 11.2L75.7 11.2L75.7 10.5L78.9 10.5L78.9 9.9L82.9 9.9L82.9 9.2L88.2 9.2Z","M-88.8 9.2L-82.2 9.2L-82.2 9.9L-78.3 9.9L-78.3 10.5L-75.7 10.5L-75.7 11.2L-72.4 11.2L-72.4 11.8L-67.8 11.8L-67.8 12.5L-62.5 12.5L-62.5 13.2L-61.8 13.2L-61.8 15.1L-62.5 15.1L-65.8 15.1L-65.8 14.5L-70.4 14.5L-70.4 13.8L-77.6 13.8L-77.6 13.2L-82.2 13.2L-82.2 12.5L-87.5 12.5L-87.5 11.8L-88.8 11.8L-88.8 11.2L-89.5 11.2L-89.5 9.9L-88.8 9.9Z","M-63.2 18.4L-61.8 18.4L-61.8 21.1L-65.1 21.1L-65.1 21.7L-69.1 21.7L-69.1 22.4L-73 22.4L-73.7 23.7L-76.3 23.7L-76.3 24.3L-82.2 24.3L-82.2 25L-87.5 25L-88.2 25L-88.2 22.4L-85.5 22.4L-85.5 21.7L-82.9 21.7L-82.9 21.1L-79.6 21.1L-79.6 20.4L-76.3 20.4L-76.3 19.7L-73.7 19.7L-73.7 20.4L-71.7 20.4L-71.7 19.7L-67.1 19.7L-67.1 19.1L-63.2 19.1Z","M62.5 18.4L63.2 18.4L63.2 19.1L67.8 19.1L67.8 19.7L71.7 19.7L71.7 20.4L74.3 20.4L74.3 19.7L76.3 19.7L76.3 20.4L80.3 20.4L80.3 21.1L82.9 21.1L82.9 21.7L86.2 21.7L86.2 22.4L89.5 22.4L89.5 23.7L90.1 23.7L90.1 24.3L89.5 24.3L89.5 25L82.9 25L82.9 24.3L77.6 24.3L77.6 23.7L74.3 23.7L73.7 22.4L69.1 22.4L69.1 21.7L65.1 21.7L65.1 21.1L62.5 21.1Z","M-62.5 25.7L-61.8 25.7L-61.8 28.3L-63.2 28.3L-63.2 28.9L-64.5 28.9L-64.5 29.6L-66.4 29.6L-66.4 30.3L-68.4 30.3L-68.4 30.9L-70.4 30.9L-70.4 31.6L-71.7 31.6L-71.7 32.2L-73.7 32.2L-73.7 33.6L-75 33.6L-75 34.2L-77.6 34.2L-77.6 34.9L-79.6 34.9L-79.6 35.5L-81.6 35.5L-81.6 36.2L-84.2 36.2L-84.2 35.5L-84.2 33.6L-82.2 33.6L-82.2 32.9L-80.9 32.9L-80.9 32.2L-79.6 32.2L-79.6 31.6L-78.3 31.6L-78.3 30.9L-76.3 30.9L-76.3 30.3L-74.3 30.3L-74.3 28.9L-73.7 28.9L-73.7 30.3L-73 30.3L-73 29.6L-71.1 29.6L-71.1 28.9L-69.1 28.9L-69.1 28.3L-67.8 28.3L-67.8 27.6L-65.8 27.6L-65.8 27L-63.8 27L-63.8 26.3L-62.5 26.3Z","M62.5 27L63.8 27L63.8 27.6L65.8 27.6L65.8 28.3L67.8 28.3L67.8 28.9L70.4 28.9L70.4 29.6L72.4 29.6L72.4 30.3L74.3 30.3L74.3 29.6L75 29.6L75 30.3L77.6 30.3L77.6 30.9L79.6 30.9L79.6 31.6L81.6 31.6L82.2 32.9L84.9 32.9L84.9 33.6L85.5 33.6L85.5 35.5L84.9 35.5L84.9 36.2L82.9 36.2L82.9 35.5L80.3 35.5L80.3 34.9L77.6 34.9L77.6 34.2L75 34.2L75 33.6L74.3 33.6L73.7 32.2L71.1 32.2L71.1 31.6L69.1 31.6L69.1 30.9L66.4 30.9L66.4 30.3L64.5 30.3L64.5 29.6L62.5 29.6Z"]
  }
  let elonFrontalCache = null
  function getElonFrontal() {
    if (!elonFrontalCache && typeof Path2D !== "undefined") {
      elonFrontalCache = {
        head: new Path2D(elonFrontalData.head),
        hair: new Path2D(elonFrontalData.hair),
        lEarPink: new Path2D(elonFrontalData.lEarPink),
        rEarPink: new Path2D(elonFrontalData.rEarPink),
        whiskers: elonFrontalData.whiskers.map((d) => new Path2D(d))
      }
    }
    return elonFrontalCache
  }
  function path(c, d, fill, stroke = null, width = 1) {
    const p = typeof d === 'string' ? new Path2D(d) : d
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.stroke(p)
    }
  }
  function ellipse(c, x, y, rx, ry, fill, stroke = null, width = 1) {
    c.beginPath()
    c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, 2 * Math.PI)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function round(c, x, y, w, h, r, fill, stroke = null, sw = 1.4) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.lineWidth = sw
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  const colorValues = new Map()
  function channels(hex) {
    let value = colorValues.get(hex)
    if (value === undefined) {
      value = Number.parseInt(hex.slice(1), 16)
      if (colorValues.size >= 256) colorValues.clear()
      colorValues.set(hex, value)
    }
    return value
  }
  function blend(a, b, t) {
    // Some layered shadows are already CSS rgb() colors. Preserve their existing handling.
    if (a[0] !== '#' || b[0] !== '#') {
      const channel = i => Math.round(parseInt(a.slice(i,i+2),16)*(1-t) + parseInt(b.slice(i,i+2),16)*t)
      return 'rgb(' + [1,3,5].map(channel).join(',') + ')'
    }
    const from = channels(a), to = channels(b), f = 1 - t
    const r = Math.round((from >> 16) * f + (to >> 16) * t)
    const g = Math.round((from >> 8 & 255) * f + (to >> 8 & 255) * t)
    const blue = Math.round((from & 255) * f + (to & 255) * t)
    return 'rgb(' + r + ',' + g + ',' + blue + ')'
  }
  function gradient(c, x1, y1, x2, y2, stops) {
    const g = c.createLinearGradient(x1, y1, x2, y2)
    for (const [f, color] of stops) g.addColorStop(f, color)
    return g
  }
  // Draw in coat coordinates inside the current head or torso silhouette.
  // The same fixed patches move with the cat across portraits and poses.
  function coatDetail(c, p, face) {
    const style = p.marking
    const bib = p.bib, shade = p.shadow, accent = p.accent || p.light
    const colored = p.fur
    const fill = (d, color) => path(c, d, color)
    const line = (d, color, width) => path(c, d, null, color, width)
    const wash = (a, b, f = 1) => {
      const g = gradient(c, -22, -60, 24, 68, [[0,a],[f,b],[1,b]])
      c.fillStyle = g
      c.fillRect(-140,-140,280,280)
    }
    const blaze = 'M-80 42 Q-39 28 -20 12 Q-11 4 -5 -18 Q-2 -31 2 -32 Q7 -30 12 -10 Q18 11 39 24 Q57 33 82 37 L90 84 H-85 Z'
    const cap = 'M-81 -97 H-3 Q8 -64 -5 -44 C-15 -30 -20 -4 -41 0 Q-53 3 -64 -11 Z'
    const saddle = 'M-91 -81 C-65 -70 -12 -74 0 -47 C11 -26 -19 -11 -27 8 C-35 27 -64 29 -85 12Z'
    switch (style) {
      case 'bicolor':
      case 'maskV':
        if (face) fill(blaze, bib)
        else if (!p.chest) fill('M-52 -80 Q-30 -49 -17 -29 Q-5 -9 0 28 Q10 0 18 -22 Q24 -40 41 -65 L42 -100 H-52Z',bib)
        break
      case 'mitted':
        if (face) fill('M-42 33 Q-22 40 -8 31 Q3 24 18 32 Q23 39 39 40 Q25 65 -6 65 Q-33 64 -42 33Z',bib)
        else if (!p.chest) fill('M-35 -80 Q-31 -29 -9 -10 Q6 8 9 37 Q26 0 32 -36 L43 -78Z',bib)
        break
      case 'harlequin':
      case 'van':
        c.fillStyle=bib;c.fillRect(-140,-140,280,280)
        if (face) {
          fill(cap,colored)
          fill('M10 -97 H83 L76 -19 Q56 -10 39 -23 Q25 -30 20 -43 Q15 -57 10 -62Z',colored)
          if (style==='harlequin') fill('M-71 16 Q-48 10 -42 29 Q-39 40 -53 47 L-74 51Z',shade)
        } else if (style==='harlequin') {
          fill(saddle,colored)
          fill('M80 12 Q55 -7 40 4 C22 16 41 27 30 45 Q19 63 36 79 H90Z',colored)
        } else fill('M-88 23 Q-55 19 -54 49 Q-52 63 -71 69 L-91 76Z',colored)
        break
      case 'calico':
      case 'tortie':
      case 'torbie': {
        const white = style==='calico'
        if (white) {c.fillStyle=bib;c.fillRect(-140,-140,280,280)}
        if (face) {
          fill('M-84 -104 L-6 -101 Q6 -58 -3 -35 C-12 -16 -10 -7 -23 3 Q-41 17 -69 5Z',shade)
          fill('M12 -100 H86 V4 Q65 19 49 25 C31 32 16 20 19 5 Q23 -12 10 -30 Q4 -42 12 -60Z',accent)
          fill('M-77 21 Q-53 13 -42 25 Q-34 38 -51 46 Q-64 52 -81 48Z',white?accent:shade)
          if (!white) fill('M-15 -63 Q1 -51 -6 -30 Q-11 -20 -10 -8 Q-22 -21 -21 -36Z',accent)
        } else {
          fill(saddle,shade)
          fill('M24 -90 Q59 -70 57 -49 C55 -26 26 -25 35 -6 Q52 20 75 5 L92 -85 Z',accent)
          fill('M-87 18 Q-67 0 -48 11 C-25 25 -58 29 -48 49 Q-37 67 -61 78 L-87 85Z',accent)
          fill('M87 18 Q57 6 43 32 Q36 60 9 59 Q-4 69 7 83 H91Z',shade)
        }
        if (style==='torbie') for (const k of [-1,1]) for(let i=0;i<3;i++) {
          c.save();c.scale(k,1);fill('M51 '+(-29+i*15)+' q-20 12 -31 9 q11 8 35 -2Z',shade);c.restore()
        }
        break
      }
      case 'classic':
      case 'spotted':
      case 'rosette':
      case 'lynx': {
        if (face) {
          for(const k of [-1,1]){
            c.save();c.scale(k,1)
            fill('M5 -62 Q4 -38 12 -23 Q13 -41 19 -56Z',shade)
            fill('M24 -56 Q22 -45 23 -35 Q28 -41 33 -56Z',shade)
            fill('M71 0 Q56 13 38 12 Q47 21 69 9Z',shade)
            if (style==='rosette') {
              fill('M34 -42 Q37 -40 36 -34 Q35 -29 30 -28 Q33 -34 30 -35 Q29 -41 34 -42Z',shade)
              fill('M43 -32 Q48 -33 49 -27 Q48 -23 45 -23 Q47 -29 41 -28Z',shade)
              line('M19 2 Q17 7 12 10',shade,1.7)
            }
            if(style==='classic'||style==='lynx')fill('M69 16 Q55 25 41 26 Q51 31 68 22Z',shade)
            else for(const [x,y,r] of [[50,24,3],[58,20,2.8],[56,30,2]]) ellipse(c,x,y,r,r*.66,shade)
            c.restore()
          }
        } else if(style==='classic') {
          for(const k of [-1,1]){
            c.save();c.scale(k,1)
            fill('M30 -85 C5 -49 14 -30 34 -22 C61 -12 64 8 49 17 C30 30 19 15 28 4 C33 -3 44 -2 43 5 Q39 13 34 8 Q34 20 46 12 C57 2 46 -5 36 -7 C16 -14 10 10 16 24 C25 42 51 39 65 20 Q76 4 69 -27 C52 -14 36 -36 29 -43 Q16 -53 47 -82Z',shade)
            fill('M62 37 Q52 55 19 55 Q36 69 66 53Z',shade);c.restore()
          }
        } else if(style==='lynx') {
          for(let j=0;j<4;j++)fill('M-82 '+(-58+j*18)+' q19 0 36 13 q-17 -2 -36 -5Z',shade)
        } else {
          for(let row=0;row<6;row++)for(let col=0;col<6;col++){
            const n=row*7+col, x=-74+col*28+(row%2)*12+Math.sin(n*3)*4,y=-63+row*26+Math.cos(n)*5
            c.save();c.translate(x,y);c.rotate(Math.sin(n*2)*.5)
            if(style==='rosette'){
              fill('M-9 1 Q-11 -7 -3 -8 Q4 -9 9 -4 L7 -2 Q1 -6 -3 -3 Q-7 1 -4 5 L-6 8 Q-11 6 -9 1Z',shade)
              ellipse(c,1,0,4.4,3.2,blend(colored,accent,.65))
            } else ellipse(c,0,0,5+n%3,3+n%2,shade)
            c.restore()
          }
        }
        break
      }
      case 'ticked':
      case 'shaded':
      case 'chinchilla':
      case 'smoke': {
        const tips = style==='smoke'?.79:style==='shaded'?.46:style==='chinchilla'?.25:.35
        wash(blend(colored,shade,tips),style==='ticked'?colored:blend(colored,bib,.78),.90)
        for(let row=0;row<5;row++)for(let col=0;col<12;col++){
          const n=row*13+col, x=-79+col*15+(row%2)*6,y=-60+row*12+Math.sin(n)*4
          c.save();c.globalAlpha*=style==='ticked'?.30:.12
          line('M'+x+' '+y+' q2 4 4 5',shade,1.3);c.restore()
        }
        break
      }
      case 'mink':
        if (face) {c.globalAlpha*=.28;wash(colored,shade)}
        else wash(blend(colored,shade,.25),colored)
        break
      case 'sepia':
        if (face) {c.globalAlpha*=.47;wash(colored,shade)}
        else wash(blend(colored,shade,.48),colored)
        break
    }
    if (p.profile==='rex' || p.profile==='bare') {
      c.save();c.globalAlpha*=p.profile==='rex'?.32:.25
      const count=face?3:6
      for(let i=0;i<count;i++) {
        const y=(face?-39:-55)+i*(face?5:16)
        line('M-23 '+y+' q8 -3 14 1 t12 0 t12 0',shade,1.2)
      }
      c.restore()
    }
  }

  function headGeometry(p, tilt, yaw, brace, view) {
    const s = Math.abs(yaw),
      dir = yaw < 0 ? -1 : 1,
      profile = Math.min(1, Math.max(0, (s - 0.4) / 0.6)),
      sideEar = profile * profile * (3 - 2 * profile)
    const transform = new DOMMatrix()
    if (view)
      transform.multiplySelf(
        new DOMMatrix([1, view.roll, view.skew, 1 + view.depth, 0, 0])
      )
    transform
      .rotateSelf((tilt * 180) / Math.PI)
      .scaleSelf(dir * (p.tufts ? 1.065 : 1), 1)
    const interp = (a, b) => a + (b - a) * s
    // The lower cheek follows the leaning neck. The crown stays over
    // the eye sockets while the jaw overlaps the shoulder below it.
    const jaw = view?.jaw || 0
    const cheek = (y) => jaw * Math.max(0, Math.min(1, y / 41))
    const pt = (ax, ay, bx, by) => {
      const lower = cheek(ay)
      return (
        interp(ax, bx) +
        lower * (ax * 0.044 - dir * 7.4) +
        ' ' +
        (interp(ay, by) + 2.7 * lower)
      )
    }
    const tracking = view?.attention || 0
    const glance = tracking * s
    const pitch = view?.pitch || 0
    // Change the cheek arc around the fixed eyes, chin and ear tips.
    const fullness = ((p.headRoundness ?? 1) - 1) * (1 - sideEar)
    // The muzzle foreshortens below the eyes as the cat tips its head down.
    const chinLift =
      tracking *
        (1 +
          10.5 * pitch +
          (2.8 * Math.abs(view?.faceAngle || 0)) / 0.59 +
          1.8 * jaw) +
      11 * (view?.keyBow || 0)
    // When the eyes follow the pointer, the temples stay over the cheeks.
    // A full handover turn also exposes the side of the jaw.
    function skull(ax, ay, bx, by, profileX = bx, profileY = by) {
      bx += (profileX - bx) * sideEar
      by += (profileY - by) * sideEar
      const lower = cheek(ay)
      const edgeWeight = Math.min(1, Math.abs(ax) / 54)
      const cheekWidth = glance * (3.1 + 8 * jaw) - 1.3 * jaw
      const sideShift =
        ax < 0 ? -4 : 4 + 23 * Math.min(1, Math.max(0, (ay + 11) / 42))
      const fraction = Math.max(0, Math.min(1, ay / 56))
      const cheekArc = Math.max(0, 1 - ((ay + 1) / 56) ** 2)
      const lift = chinLift * fraction * fraction * (3 - 2 * fraction)
      let x =
        interp(ax, bx) +
        lower * (ax * 0.044 - dir * 7.4) +
        glance * edgeWeight * sideShift +
        (ax / 66) * cheekWidth +
        ax * fullness * cheekArc
      let y = interp(ay, by) + glance * (ay - by) * 0.77 + 2.7 * lower - lift
      const shapeBlend = 1 - sideEar
      if (p.faceShape && shapeBlend > 0.001) {
        if (p.faceShape === 'slim') {
          // Sam: full normal upper cheekbones & wide-set cat ears, tapering cleanly ONLY in the lower jaw
          // into v10's distinct, youthful V-oval chin!
          if (ay < -10) y -= Math.min(1, (-10 - ay) / 43) * 4.5 * shapeBlend
          if (ay > 16) {
            const t = Math.min(1, (ay - 16) / 45.5)
            x -= ax * (0.14 * t + 0.14 * t * t) * shapeBlend
            y += t * t * 13.0 * shapeBlend
          }
        } else if (p.faceShape === 'highDome') {
          // Dario: taller wide smooth dome forehead, balanced oval cheeks, soft rounded U-chin.
          if (ay < -6) {
            x += ax * 0.03 * shapeBlend
            y -= Math.min(1, (-6 - ay) / 47) * 9.5 * shapeBlend
          } else if (ay > 18) {
            x -= ax * 0.05 * Math.min(1, (ay - 18) / 42) * shapeBlend
            if (ay > 42 && Math.abs(ax) > 14 && Math.abs(ax) < 46)
              y += 2.6 * shapeBlend
          }
        } else if (p.faceShape === 'square') {
          // Elon: exact pixel-measured v10 jawline & silhouette (x=±71 cheeks, jaw corner (±61.5, 50.5),
          // horizontal-tangent square chin floor (0, 72.0) passing through (±41.8, 60) & (±25.6, 65.5)).
          if (ay < -12) y -= Math.min(1, (-12 - ay) / 41) * 9.5 * shapeBlend
          if (ay >= -12 && ay <= 20) {
            x += ax * 0.068 * shapeBlend
          } else if (ay > 20 && ay <= 40) {
            // rim[3] (67.5, 35) -> (71.5, 43.5): straight vertical cheek walls!
            x += ax * 0.06 * shapeBlend
            y += 8.5 * shapeBlend
          } else if (ay > 40 && ay <= 54) {
            // rim[4] (54.5, 47) -> (61.2, 49.5): crisp v10 jaw corner!
            x += ax * 0.122 * shapeBlend
            y += 2.4 * shapeBlend
          } else if (ay > 54) {
            // rim[5] (39, 61) -> (25.0, 71.4) & rim[6] (0, 61.5) -> (0, 71.1): exact flat-rounded v10 square chin!
            if (Math.abs(ax) > 12) {
              x -= ax * 0.36 * shapeBlend
              y += 10.4 * shapeBlend
            } else {
              y += 9.8 * shapeBlend
            }
          }
        } else if (p.faceShape === 'broadDome') {
          // Demis: tall wide dome forehead & soft, plump, friendly round-oval lower cheeks.
          if (ay < -6) {
            x += ax * 0.03 * shapeBlend
            y -= Math.min(1, (-6 - ay) / 47) * 9.0 * shapeBlend
          } else if (ay > 16 && ay < 52) {
            x += ax * 0.035 * Math.sin(((ay - 16) / 36) * Math.PI) * shapeBlend
          }
        }
      }
      return [x, y]
    }
    // Quadratic cheek segments run from the far temple through the chin
    // to the near temple. The neck and face use these same landmarks.
    const rim = [
      skull(
        63,
        -11.5,
        59 - 9 * brace,
        -36 + 4 * brace,
        63 - 13 * brace,
        -36 + 4 * brace
      ),
      skull(66.5, 0, 66 - 7 * brace, -25, 71 - 16 * brace, -26),
      skull(66.5, 13.5, 65 - 8 * brace, -8, 67 - 14 * brace, -8),
      skull(67.5, 35, 65 - 11 * brace, 16, 66 - 13 * brace, 12),
      skull(54.5, 47, 44 + 3 * brace, 29, 54 - 12 * brace, 26),
      skull(39, 61, 41, 47 - 16 * brace, 42 - 11 * brace, 36),
      skull(
        0,
        61.5,
        23 - 4 * brace,
        51 - 12 * brace,
        7 - 18 * brace,
        38 + 2 * brace
      ),
      skull(-39, 61, 11, 58 - 14 * brace, -15 - 14 * brace, 41 + brace),
      skull(-54.5, 47, -7, 46 - 5 * brace, -23 - 12 * brace, 29 + 3 * brace),
      skull(-67.5, 35, -16.5, 40 - 2.5 * brace, -30 - 14 * brace, 18),
      skull(-66.5, 13.5, -20.5, 22.5 - 1.25 * brace, -24 - 15 * brace, 1),
      skull(-66.5, 0, -24.5, 5, -21 - 14 * brace, -12),
      skull(-63, -11.5, -23, -24, -17 - 13 * brace, -25)
    ]
    return {
      transform,
      rim,
      s,
      dir,
      sideEar,
      jaw,
      cheek,
      pt,
      tracking,
      glance,
      pitch,
      skull
    }
  }
  function head(
    c,
    id,
    lookX = 0,
    lookY = 0,
    blink = 1,
    tilt = 0,
    yaw = 0,
    brace = 0,
    torso = null,
    crownDrop = 0,
    view = null
  ) {
    const p = cats[id]
    const {
      transform,
      rim,
      s,
      dir,
      sideEar,
      jaw,
      cheek,
      pt,
      tracking,
      glance,
      pitch,
      skull
    } = torso?.geometry ?? headGeometry(p, tilt, yaw, brace, view)
    const isPersona = Boolean(p.hairStyle || p.faceShape || p.eyeStyle)
    const headFur = p.faceFur || p.fur
    const edge = isPersona
      ? '#3a2f2a'
      : p.pattern === 'solid'
        ? blend(p.fur, '#746e68', 0.04 + sideEar * 0.31)
        : p.pattern === 'tabby'
          ? blend(p.fur, '#28171e', 0.43)
          : blend(p.fur, '#302820', 0.28 + sideEar * 0.42)
    const headStrokeW =
      p.faceShape === 'square' ? 2.75 : isPersona ? 2.15 : 1.3
    c.save()
    c.transform(transform.a, transform.b, transform.c, transform.d, 0, 0)
    const localLook = lookX * dir
    const skullPoint = (...coordinates) => skull(...coordinates).join(' ')
    const cheeks = rim
      .slice(1)
      .map((point, i) => (i % 2 ? ' ' : ' Q') + point.join(' '))
      .join('')
    // The smooth skull bounds the facial markings; the visible coat includes
    // both ears and the intervening crown in the very same perimeter.
    const crown = skullPoint(0, -53 + crownDrop, 13, -61)
    const face = `M${crown}
      C${skullPoint(30, -53 + crownDrop, 36 - 4 * brace, -59 + brace)} ${skullPoint(58, -34.5 + crownDrop * 0.64, 53 - 8 * brace, -50 + 3 * brace)} ${skullPoint(63, -11.5, 59 - 9 * brace, -36 + 4 * brace, 63 - 13 * brace, -36 + 4 * brace)}
      ${cheeks}
      C${skullPoint(-58, -34.5 + crownDrop * 0.64, -26, -48)} ${skullPoint(-30, -53 + crownDrop, -6, -66)} ${crown}Z`
    const earDepth = view?.depth || 0
    function ear(k) {
      const near = k < 0
      const tuft = p.tufts ? 9 : 0
      const bowed = view?.bow || 0
      const folded = p.profile === 'fold'
      const curled = p.profile === 'curl'
      const rounded = p.profile === 'round' || p.profile === 'flat'
      const foldEar = view?.foldEar?.(k) || 0
      const tipX = 6*bowed + 6*foldEar + (folded ? 58 : curled ? 56 : rounded ? 45 : 49) + (p.faceShape === 'square' ? 21.5 * (1 - sideEar) : 0) - s * (near ? 17 : 6)
      const tipY =
        7*bowed + 9*foldEar + (folded ? -52 : curled ? -83 : rounded ? -74 : -81) - 41 * ((p.earHeight ?? 1) - 1) - (p.faceShape === 'square' ? 19.5 * (1 - sideEar) : 0) + crownDrop * 1.16 - tuft + s * 4.5 + earDepth * (-14 + k * s * 58)
      const notchX = 20 + (p.faceShape === 'square' ? 17 * (1 - sideEar) : 0) + s * (near ? -24 : 15)
      const notchY = -49 - (p.faceShape === 'square' ? 16 * (1 - sideEar) : 0) + crownDrop - earDepth * 27
      // Project the same ear landmarks into the side view. Each patch uses
      // this frame too, so the pink skin follows the rim during a glance.
      function point(x, y, profileX, profileY) {
        return [
          k * x * (1 - sideEar) + (profileX - brace * 8) * sideEar,
          y * (1 - sideEar) + (profileY + brace * (near ? 5 : 3)) * sideEar
        ]
      }
      const templeLocation = near
        ? skull(-63, -11.5, -23, -24, -17 - 13 * brace, -25)
        : skull(
            63,
            -11.5,
            59 - 9 * brace,
            -36 + 4 * brace,
            63 - 13 * brace,
            -36 + 4 * brace
          )
      const temple = templeLocation.join(' ')
      const [templeX, templeY] = templeLocation
      const [cheekX, cheekY] = near
        ? skull(-66.5, 0, -24.5, 5, -21 - 14 * brace, -12)
        : skull(66.5, 0, 66 - 7 * brace, -25, 71 - 16 * brace, -26)
      const tangent = [
        templeX + (templeX - cheekX) * 0.79,
        templeY + (templeY - cheekY) * 0.79
      ].join(' ')
      const wall = point(
        tipX + 3.5,
        tipY + 18,
        near ? -26 : 43,
        near ? -60 : -68
      )
      const outerTip = point(
        tipX + 3,
        tipY + 5,
        near ? -24 : 32,
        (near ? -73 : -82) - tuft
      )
      const cap = point(
        tipX + 2,
        tipY - 2,
        near ? -24 : 28,
        (near ? -78 : -87) - tuft
      )
      const innerTip = point(
        tipX - (folded ? 11 : curled ? 8 : rounded ? 5 : 2.2),
        tipY + 0.7,
        near ? -17 : 21,
        (near ? -75 : -82) - tuft
      )
      const slope = point(
        (tipX + notchX) / 2,
        (tipY + notchY) / 2 - 3,
        near ? -4 : 14,
        near ? -70 : -75
      )
      const notch = point(notchX, notchY, near ? 7 : 10, near ? -62 : -63)
      const up = `C${tangent} ${wall} ${outerTip} Q${cap} ${innerTip} Q${slope} ${notch}`
      const down = `Q${slope} ${innerTip} Q${cap} ${outerTip} C${wall} ${tangent} ${temple}`
      const pinkTop = point(
        tipX + 1.4,
        tipY + 8.5,
        near ? -21 : 30,
        (near ? -67 : -78) - tuft
      )
      const pinkBase = point(
        tipX + 6.8,
        tipY + 35 - earDepth * 17,
        near ? -21 : 42,
        near ? -38 : -60
      )
      const pinkInner = point(
        notchX * 0.67 + tipX * 0.33,
        tipY * 0.35 + notchY * 0.65,
        near ? 7 : 15,
        near ? -56 : -66
      )
      return {
        temple,
        notch,
        cap,
        tip: outerTip.map((n, i) => .25 * n + .50 * cap[i] + .25 * innerTip[i]),
        up,
        down,
        pink: p.marking
          ? `M${pinkTop} Q${pinkBase[0]+k*.8} ${pinkBase[1]-8} ${pinkBase} Q${pinkInner[0]+k*2} ${pinkInner[1]-1} ${pinkInner} Q${pinkTop[0]-k*4} ${pinkTop[1]} ${pinkTop}Z`
          : `M${pinkTop} L${pinkBase} L${pinkInner}Z`
      }
    }
    const nearEar = ear(-1),
      farEar = ear(1)
    const crownX = s * 16 * (1 - sideEar) + (9 - 8 * brace) * sideEar
    const crownRaise =
      (p.faceShape === 'highDome'
        ? 9.0
        : p.faceShape === 'broadDome'
          ? 8.5
          : p.faceShape === 'slim'
            ? 4.5
            : p.faceShape === 'square'
              ? 18.0
              : 0) *
      (1 - sideEar)
    const crownY =
      (-53 - crownRaise + crownDrop - earDepth * 27) * (1 - sideEar) +
      (-63 + 4 * brace) * sideEar
    const span = 11 * (1 - sideEar)
    const bridge = `C${crownX - span} ${crownY - 0.7} ${crownX + span} ${crownY - 0.7} ${farEar.notch}`
    const outline = new Path2D(
      `M${nearEar.temple} ${nearEar.up} ${bridge} ${farEar.down} ${cheeks}Z`
    )
    const faceColor = isPersona
      ? headFur
      : p.marking
        ? gradient(c, -39,-57,36,59,[[0,blend(p.fur,p.light,.38)],[.47,p.fur],[1,blend(p.fur,p.shadow,.13)]])
        : p.pattern !== 'tuxedo'
          ? p.fur
          : gradient(c, -60 * dir, -38, 61 * dir, 48, [
              [0, p.light],
              [0.38, p.fur],
              [1, blend(p.fur, p.shadow, 0.09)]
            ])
    if (p.hairStyle === 'highCurls' && p.hairColor) {
      // Dario: lush, voluminous dark-brown scalloped curly halo behind the ears & temples!
      const hc = p.hairColor
      const curlShade = blend(hc, '#180f0a', 0.52)
      const curlHi = blend(hc, '#7c5b46', 0.36)
      const hShift = s * 14 * (1 - sideEar)
      const hy = crownDrop * 0.9 - earDepth * 14
      c.save()
      if (sideEar < 0.75) {
        c.globalAlpha *= 1 - Math.max(0, (sideEar - 0.45) / 0.3)
        c.translate(hShift, hy)
        c.scale(dir * (1 - 0.14 * s), 1)
        const curlyCloud =
          'M-61 14 C-76 12 -83 0 -75 -12 C-85 -22 -82 -40 -69 -46 C-75 -58 -65 -70 -52 -69 C-47 -83 -31 -87 -19 -78 C-9 -92 10 -92 20 -79 C33 -87 48 -82 53 -69 C66 -70 76 -58 70 -46 C82 -40 85 -22 75 -12 C83 0 76 12 61 14 L52 6 L52 -48 L-52 -48 L-52 6 Z'
        path(c, curlyCloud, hc, edge, 2.2)
        // Rich interior curly ringlet swirls all around the sides & top crown!
        const sideSwirls =
          'M-70 -16 C-76 -21 -73 -29 -66 -28 C-62 -27 -62 -20 -66 -19 M-67 -37 C-72 -43 -67 -51 -60 -48 M-66 0 C-72 -3 -71 -10 -65 -10 ' +
          'M70 -16 C76 -21 73 -29 66 -28 C62 -27 62 -20 66 -19 M67 -37 C72 -43 67 -51 60 -48 M66 0 C72 -3 71 -10 65 -10 ' +
          'M-34 -71 C-38 -77 -30 -82 -24 -76 M-10 -78 C-14 -85 -4 -89 3 -82 M16 -76 C22 -83 32 -81 34 -73'
        path(c, sideSwirls, null, curlShade, 1.7)
        path(
          c,
          'M-69 -22 Q-64 -26 -62 -20 M69 -22 Q64 -26 62 -20 M-22 -74 Q-15 -79 -10 -73 M6 -80 Q13 -84 18 -77',
          null,
          curlHi,
          1.25
        )
      }
      c.restore()
    }
    if (p.tufts && p.marking) {
      for (const [k, ear, cheek] of [[-1, nearEar, rim[10]], [1, farEar, rim[2]]]) {
        c.save()
        c.translate(...ear.tip)
        c.scale(k, 1)
        path(c, 'M-2 3L-1-3 1-1 2-8 4-1 5-3 4 4Z', p.shadow)
        c.restore()
        // The fringe grows out of the projected cheek, including in profile.
        c.save()
        c.translate(...cheek)
        c.scale(k * (1 - .55 * sideEar), 1)
        path(c, 'M-6-3Q1 0 7 4L3 4 8 10 2 8 3 12-7 7Z', p.fur)
        c.restore()
      }
    }
    if (p.longhair) {
      for (const [k, side] of [[-1,rim[10]],[1,rim[2]]]) {
        c.save();c.translate(...side);c.scale(k*(1-.45*sideEar),1)
        path(c,'M-6 -11 Q2 -6 8 1 L4 1 Q6 6 11 9 L5 9 Q7 14 9 16 Q0 14 -6 8Z',p.fur)
        c.restore()
      }
    }
    view?.onHead?.(outline, c.getTransform(), crownX, crownY)
    const elonFront =
      p.faceShape === 'square'
        ? 1 - Math.min(1, Math.max(0, (sideEar - 0.35) / 0.35))
        : 0
    const elonProfile = p.faceShape === 'square' ? 1 - elonFront : 1
    if (elonProfile > 0.001) {
      c.save()
      c.globalAlpha *= elonProfile
    path(c, outline, faceColor)
    if (p.pattern === 'point' || p.faceShape === 'square') {
      // Only the ears carry the ear-shell tint. The lighter jaw meets
      // the same coat on the neck, including along its antialiased edge.
      const ears = new Path2D(face)
      ears.rect(-145, -155, 290, 155)
      c.save()
      c.clip(outline)
      c.clip(ears, 'evenodd')
      c.fillStyle = p.faceShape === 'square' ? '#cbc5be' : p.shadow
      c.fillRect(-145, -155, 290, 155)
      c.restore()
    }
    if (view?.bow) {
      // The forehead passes in front of the arched back. Keep the ear rims legible.
      c.save()
      c.globalAlpha *= .78*view.bow
      c.beginPath()
      c.rect(-100,-130,200,107)
      c.rect(12,-25,90,102)
      c.clip()
      path(c,outline,null,edge,1.35)
      c.restore()
    }
    let relative, silhouette
    c.save()
    if (torso) {
      relative = c.getTransform().inverse().multiply(torso.transform)
      silhouette = new Path2D()
      silhouette.addPath(torso.path, relative)
      const outside = new Path2D()
      outside.rect(-145, -155, 290, 265)
      outside.addPath(silhouette)
      c.save()
      c.clip(outside, 'evenodd')
      path(c, outline, null, edge, headStrokeW)
      c.restore()
      if (isPersona) {
        // Keep each persona cat's signature chin contour (Sam's V-chin, Elon's square jaw, etc.)
        // crisp and unobstructed above the collar!
        c.save()
        c.globalAlpha *= 1 - sideEar * 0.7
        path(c, `M${rim[0].join(' ')} ${cheeks}`, null, edge, headStrokeW)
        c.restore()
      }
      // The rear cheek joins the neck, while the leading side of the
      // muzzle remains visible in front of the shoulder during the turn.
      if (sideEar > 0) {
        c.clip(silhouette)
        c.beginPath()
        c.rect(42 - brace * 4, -76, 58, 118)
        c.rect(18 - 8 * brace, 28, 62, 35)
        c.clip()
        c.globalAlpha *= sideEar
        path(c, outline, null, edge, headStrokeW)
      }
    } else path(c, outline, null, edge, headStrokeW)
    c.restore()
    c.save()
    c.clip(outline)
    if (p.pattern === 'point') c.clip(new Path2D(face))
    const center = s * (50 + 8 * sideEar)
    if (p.pattern === 'point') {
      c.save()
      c.translate(center, 6 + sideEar * (3 - brace))
      c.scale(1, 0.78 - sideEar * 0.09)
      const mask = c.createRadialGradient(0, 0, 0, 0, 0, 62)
      for (const [at, light] of [
        [0, 0],
        [0.38, 0.012],
        [0.48, 0.04],
        [0.62, 0.24],
        [0.75, 0.48],
        [0.86, 0.78],
        [0.96, 0.98],
        [1, 1]
      ]) {
        mask.addColorStop(at, blend(p.shadow, p.fur, light))
      }
      c.fillStyle = mask
      c.fillRect(-70, -70, 140, 140)
      c.restore()
    } else if (p.pattern === 'tabby') {
      for (const [i, [stripeX, depth]] of [
        [-20, 21.5],
        [-7, 31.5],
        [7, 31.5],
        [20, 21.5]
      ].entries()) {
        const x = stripeX * (1 - 0.1 * tracking)
        const sx = 22 + i * 7.2
        const tip = sx + 10 - i * 0.9
        path(
          c,
          `M${pt(x - 4, -57, sx - 2.3, -48)} Q${pt(x - 5, -40 + 5 * tracking, sx + 1, -39)} ${pt(x - Math.sign(x) * 0.8, -53 + depth + 13 * tracking, tip, -23 + 5 * Math.abs(i - 1.5))}
          Q${pt(x + 5, -40 + 5 * tracking, tip + 1, -32)} ${pt(x + 4, -57, sx + 1.6, -48)}Z`,
          p.shadow
        )
      }
      for (const k of [-1, 1]) {
        const cheek = (x, y, u, v) => {
          const far = k > 0
          const profileX = far ? 118 - u : u
          const dx = far ? -32 * glance : 0
          const dy = tracking * (8 - (far ? 10 : 16) * s)
          return pt(k * x + dx, y + dy, profileX + dx, v + dy)
        }
        for (const [i, y] of [-12, 2].entries()) {
          const dy = i * 12
          path(
            c,
            `M${cheek(77, y - 3, -7, -6 + dy)} Q${cheek(56, y + 11, 8, 4 + dy)} ${cheek(38, y + 13, 23, 8 + dy)}
            Q${cheek(44, y + 21, 13, 12 + dy)} ${cheek(63, y + 12, -7, 3 + dy)} L${cheek(75, y + 6, -7, -1 + dy)}Z`,
            p.shadow
          )
        }
      }
    }
    if (p.marking) {
      c.save()
      c.translate(center * .83, -s * 4)
      c.scale(1 - .42 * s, 1)
      coatDetail(c,p,true)
      c.restore()
    }
    let chinPatch
    if (p.pattern === 'tabby' || p.pattern === 'tuxedo') {
      const chin = (x, y, px, py) => {
        const drop =
          tracking *
            (10.6 -
              3 * jaw -
              15 * earDepth +
              (7 * s * x) / 75 -
              Math.max(0, pitch) * (4.5 + 11 * Math.min(1, Math.abs(x) / 60))) -
          3 * (view?.keyBow || 0)
        return pt(x, y + drop + 21*(view?.bow||0), px, py + drop + 21*(view?.bow||0))
      }
      const cx = center * 0.9
      chinPatch = new Path2D(
        p.pattern === 'tabby'
          ? `M${chin(-75, 40, 2 - 8 * brace, 35 - brace)} Q${chin(-50.5, 33.25 + tracking * 3.75, 17, 32 - 4 * brace)} ${chin(-31.75, 29.5 + tracking * 3.75, 33, 29 - 2 * brace)} Q${chin(-13, 25.75 + tracking * 3.75, 42, 28 - brace)} ${chin(0, 25, 52, 23 - brace)} Q${chin(26, 26.5 + tracking * 7.5, 64, 22)} ${chin(75, 40, 76, 18)}
            L${pt(86, 85, 69, 65)} L${pt(-83, 85, 23, 53 - 15 * brace)}
            Q${pt(-83, 59, 20, 47 - 11 * brace)} ${pt(-78, 49, 13, 44 - 9 * brace)}
            L${pt(-75, 46, 13, 39 - 5 * brace)} L${pt(-72, 43, 2 - 8 * brace, 39)}Z`
          : `M-82 47 Q-53 43 ${cx - 21} 41 Q${cx - 7} 39 ${cx} 35 Q${cx + 7} 39 ${cx + 21} 41 Q53 43 82 47 L85 77 L-85 77Z`
      )
      path(c, chinPatch, p.bib)
    }
    c.restore()
    if (torso?.chestMarking && chinPatch) {
      // Across the shared cream patch the antialiased jaw edge is also
      // cream. Keep the coat outline wherever it borders the background.
      const chest = new Path2D()
      chest.addPath(torso.chestMarking, relative)
      c.save()
      c.clip(silhouette)
      c.clip(chest)
      c.clip(chinPatch)
      path(c, outline, null, p.bib, 1.6)
      c.restore()
    }
    c.save()
    c.clip(outline)
    if (sideEar) {
      c.save()
      c.globalAlpha *= sideEar
      const end = [20 - brace * 8, -49 + brace * 5].join(' ')
      const edgeOfEar = `Q${12 - brace * 8} ${-56 + brace * 5} ${end}`
      path(
        c,
        `M${nearEar.temple} ${nearEar.up} ${edgeOfEar} C${6 - brace * 8} ${-51 + brace * 5} ${-14 - brace * 10} ${-50 + brace * 6} ${nearEar.temple}Z`,
        p.pattern === 'point' ? p.shadow : faceColor
      )
      path(c, `M${nearEar.temple} ${nearEar.up} ${edgeOfEar}`, null, edge, 2.4)
      c.restore()
    }
    if (p.marking || isPersona || (p.pattern !== 'solid' && p.pattern !== 'point')) {
      c.save()
      if (p.marking && p.pattern === 'point') c.globalAlpha *= .48
      path(c, farEar.pink, p.ear)
      path(c, nearEar.pink, p.ear)
      c.restore()
    }
    if (p.hairStyle === 'croppedM' && p.hairColor) {
      // Demis: solid, full dark-brown close-cropped crown dome (strictly clipped to `face`, never ears!),
      // curving gracefully into a smooth high receding hairline with blended salt-and-pepper temples.
      const hc = p.hairColor
      const hy = crownDrop * 0.9 - earDepth * 14
      const shift = s * 14 * (1 - sideEar)
      c.save()
      c.clip(new Path2D(face))
      if (sideEar > 0.45) {
        c.globalAlpha *= Math.min(1, (sideEar - 0.45) / 0.3)
        c.translate(0, hy)
        // Substantial, smooth dark-brown crown cap curving from upper-front dome down behind the near ear
        path(
          c,
          'M-50 -80 L54 -80 Q44 -54 24 -44 Q4 -40 -8 -24 Q-15 -10 -17 4 Q-22 8 -26 5 L-50 10Z',
          hc
        )
        path(
          c,
          'M34 -52 Q10 -46 -6 -28',
          null,
          blend(hc, '#6a584c', 0.34),
          1.2
        )
        if (p.templeGrey) {
          c.save()
          c.globalAlpha *= 0.72
          path(c, 'M-22 -14 Q-15 -12 -16 1 Q-19 5 -23 3Z', p.templeGrey)
          path(
            c,
            'M-20 -11 l2 7 M-17 -7 l1.5 6',
            null,
            blend(p.templeGrey, '#ffffff', 0.5),
            1.0
          )
          c.restore()
        }
      }
      if (sideEar < 0.75) {
        c.globalAlpha *= 1 - Math.max(0, (sideEar - 0.45) / 0.3)
        c.translate(shift, hy)
        c.scale(1 - 0.14 * s, 1)
        // Full, thick, seamless dark-brown convex dome cap filling the entire upper skull curve
        // between both clean tan ears (zero headband gaps, zero ear paint!).
        path(
          c,
          'M-78 -92 L78 -92 L78 5 Q66 -1 61 -16 Q56 -34 38 -40 Q18 -43 0 -42 Q-18 -43 -38 -40 Q-56 -34 -61 -16 Q-66 -1 -78 5Z',
          hc
        )
        path(
          c,
          'M-26 -51 Q0 -56 26 -51 M-18 -46 Q0 -50 18 -46',
          null,
          blend(hc, '#6b5a4e', 0.32),
          1.25
        )
        if (p.templeGrey) {
          c.save()
          c.globalAlpha *= 0.68
          path(c, 'M-68 -16 Q-62 -12 -61 0 Q-64 4 -69 3Z', p.templeGrey)
          path(c, 'M68 -16 Q62 -12 61 0 Q64 4 69 3Z', p.templeGrey)
          path(
            c,
            'M-66 -12 l2.2 8 M-63 -8 l1.8 7 M66 -12 l-2.2 8 M63 -8 l-1.8 7',
            null,
            blend(p.templeGrey, '#ffffff', 0.5),
            1.0
          )
          c.restore()
        }
      }
      c.restore()
      // Seamless raised top dome crown bridging smoothly between the inner ear notches (no inner cut line!).
      if (sideEar < 0.75) {
        c.save()
        c.globalAlpha *= 1 - Math.max(0, (sideEar - 0.45) / 0.3)
        c.translate(shift, hy)
        c.scale(1 - 0.14 * s, 1)
        path(
          c,
          'M-24 -52 Q-12 -66 0 -67 Q12 -66 24 -52 L22 -42 Q0 -45 -22 -42Z',
          hc
        )
        path(c, 'M-24 -52 Q-12 -66 0 -67 Q12 -66 24 -52', null, edge, 2.0)
        c.restore()
      }
    }
    c.restore()
    c.restore()
    }
    if (p.hairStyle && p.hairStyle !== 'croppedM' && p.hairColor) {
      // Voluminous, richly textured foreground hair silhouettes with interior strand/curl linework!
      const hc = p.hairColor
      const hairInk = blend(hc, '#18100c', 0.54)
      const hairHi = blend(hc, '#c6ab90', 0.28)
      const shift = s * 14 * (1 - sideEar)
      const hy = crownDrop * 0.9 - earDepth * 15
      c.save()
      if (sideEar > 0.45) {
        c.globalAlpha *= Math.min(1, (sideEar - 0.45) / 0.3)
        c.translate(0, hy)
        if (p.hairStyle === 'quiff') {
          path(
            c,
            'M-26 -20 C-31 -43 -22 -64 -4 -72 C8 -82 26 -80 38 -69 C49 -66 58 -56 51 -47 C40 -43 22 -47 6 -45 C-8 -42 -15 -32 -18 -18 C-21 -12 -25 -14 -26 -20Z',
            hc,
            edge,
            2.1
          )
          path(
            c,
            'M-14 -61 Q10 -72 36 -62 M-6 -53 Q18 -62 42 -54 M-18 -46 Q-8 -53 4 -49 M6 -70 Q24 -73 38 -63',
            null,
            hairInk,
            1.45
          )
        } else if (p.hairStyle === 'highCurls') {
          const sideCurls =
            'M-26 -6 C-40 -10 -43 -26 -34 -35 C-44 -46 -36 -64 -20 -67 C-14 -81 4 -84 16 -75 C27 -83 43 -77 48 -64 C56 -60 56 -48 46 -46 C35 -46 22 -49 9 -46 C-6 -42 -16 -32 -18 -16 C-18 -8 -22 -5 -26 -6Z'
          path(c, sideCurls, hc, edge, 2.2)
          path(
            c,
            'M-24 -22 C-31 -27 -27 -35 -20 -33 M-26 -44 C-32 -52 -24 -59 -16 -54 M-10 -65 C-12 -73 -1 -76 6 -69 M14 -68 C19 -76 31 -74 34 -65 M32 -56 C39 -61 46 -56 44 -49',
            null,
            hairInk,
            1.6
          )
          path(
            c,
            'M-14 -59 Q-4 -66 5 -58 M10 -63 Q21 -68 29 -59 M-24 -38 Q-18 -45 -12 -38',
            null,
            blend(hc, '#7c5b46', 0.38),
            1.25
          )
        } else if (p.hairStyle === 'undercut') {
          path(
            c,
            'M-24 -10 C-31 -34 -24 -60 -5 -70 C14 -80 39 -76 55 -59 C63 -50 63 -40 52 -39 C38 -40 19 -46 2 -43 C-10 -40 -16 -28 -17 -12 C-18 -6 -22 -6 -24 -10Z',
            hc,
            edge,
            2.15
          )
          path(
            c,
            'M-12 -60 Q16 -72 46 -57 M-4 -52 Q22 -61 48 -49 M4 -67 Q26 -72 48 -60 M-16 -43 Q-8 -49 0 -46',
            null,
            hairInk,
            1.5
          )
        }
      }
      if (sideEar < 0.75) {
        c.globalAlpha *= 1 - Math.max(0, (sideEar - 0.45) / 0.3)
        c.translate(shift, hy)
        c.scale(dir * (1 - 0.14 * s), 1)
        if (p.hairStyle === 'quiff') {
          // Sam: full-width tousled upward sandy-brown crown with soft natural sideburns (wide temples!).
          const quiff =
            'M-60 -6 C-64 -26 -60 -50 -48 -63 C-41 -70 -33 -65 -28 -74 C-20 -84 -9 -78 -3 -85 C6 -89 15 -80 23 -83 C32 -84 39 -73 47 -65 C59 -53 63 -27 60 -6 C56 -6 55 -20 52 -33 C47 -44 35 -49 21 -46 C10 -44 3 -51 -7 -47 C-18 -43 -29 -49 -40 -45 C-50 -41 -52 -31 -54 -19 C-56 -10 -57 -6 -60 -6Z'
          path(c, quiff, hc, edge, 2.15)
          path(
            c,
            'M-38 -59 Q-14 -74 16 -67 M-28 -51 Q0 -65 32 -57 M-46 -50 Q-30 -59 -16 -54 M-8 -73 Q10 -78 28 -68 M14 -74 Q30 -75 40 -62 M-34 -66 Q-18 -74 -6 -69',
            null,
            hairInk,
            1.5
          )
          path(c, 'M-18 -64 Q2 -71 20 -65 M-6 -57 Q12 -63 26 -58', null, hairHi, 1.15)
        } else if (p.hairStyle === 'highCurls') {
          // Dario: high arched scalloped dark-brown curly hairline + rich inner curl texture!
          const frontLine =
            'M-43 -47 C-40 -59 -30 -61 -21 -57 C-13 -68 0 -68 10 -58 C20 -68 33 -63 39 -54 C43 -54 45 -49 43 -46 C34 -53 23 -49 12 -55 C2 -49 -10 -56 -21 -50 C-32 -55 -39 -51 -43 -47Z'
          path(c, frontLine, hc, edge, 2.0)
          path(
            c,
            'M-32 -58 C-34 -64 -26 -67 -21 -61 M-14 -63 C-16 -70 -5 -73 1 -66 M8 -64 C11 -72 22 -72 25 -63 M25 -59 C30 -65 38 -62 38 -54',
            null,
            hairInk,
            1.6
          )
          path(
            c,
            'M-26 -63 Q-18 -70 -11 -62 M-3 -71 Q6 -77 13 -67 M19 -66 Q28 -71 33 -62',
            null,
            blend(hc, '#7c5b46', 0.38),
            1.25
          )
        } else if (p.hairStyle === 'undercut' && elonFront <= 0.001) {
          const top =
            'M-70 -10 C-74 -23 -77 -36 -74 -48 L-77 -51 C-71 -65 -58 -75 -44 -81 L-47 -85 C-35 -91 -22 -93 -12 -96 L-15 -99 C-2 -99 10 -98 20 -96 L17 -101 C31 -98 42 -88 49 -77 C61 -71 72 -59 76 -45 L72 -45 C76 -33 75 -21 71 -10 C67 -16 66 -29 61 -44 C54 -61 40 -67 19 -67 C4 -67 -8 -65 -16 -68 C-24 -64 -32 -56 -38 -50 C-36 -57 -33 -64 -37 -67 C-50 -64 -60 -52 -65 -36 C-68 -25 -68 -16 -70 -10Z'
          path(c, top, hc, edge, 2.5)
        }
      }
      c.restore()
    }
    if (elonFront > 0.001) {
      const ef = getElonFrontal()
      if (ef) {
        const hc = p.hairColor || '#3a3029'
        const hairInk = blend(hc, '#18100c', 0.54)
        c.save()
        c.globalAlpha *= elonFront
        c.translate(s * 14 * (1 - sideEar), (crownDrop - 7) * 0.45 - earDepth * 12)
        c.scale(dir * (1 - 0.14 * s), 1)
        path(c, ef.head, faceColor)
        c.save()
        c.clip(ef.head)
        // Warm putty-grey outer ear shells (strictly above forehead/hairline) + exact dusty-pink inner ear triangles
        c.fillStyle = '#cbc5be'
        c.fillRect(-90, -108, 44, 50)
        c.fillRect(46, -108, 44, 50)
        path(c, ef.lEarPink, p.ear, '#3a2f2a', 1.2)
        path(c, ef.rEarPink, p.ear, '#3a2f2a', 1.2)
        // Exact traced v10 layered espresso hair + painted strand highlights & wave creases
        path(c, ef.hair, hc, '#352c27', 1.45)
        c.save()
        c.clip(ef.hair)
        path(
          c,
          'M-38 -74 Q-14 -88 14 -83 M-24 -84 Q6 -94 35 -81 M-14 -75 Q16 -83 43 -69 M-37 -58 Q-26 -69 -14 -70',
          null,
          blend(hc, '#69584a', 0.48),
          2.3
        )
        path(
          c,
          'M-40 -77 Q-14 -92 18 -87 M-28 -69 Q-10 -79 14 -77 M-16 -87 Q10 -95 39 -82 M44 -67 Q58 -54 66 -35 M-62 -47 Q-54 -63 -40 -67',
          null,
          hairInk,
          1.65
        )
        c.restore()
        // Clip-inside crisp dark outer contour so zero pixels spill outside the exact v10 silhouette!
        path(c, ef.head, null, '#352c27', 4.4)
        c.restore()
        c.restore()
      }
    }
    if (p.tufts && !p.marking) {
      for (const [k, ear] of [
        [-1, nearEar],
        [1, farEar]
      ])
        path(
          c,
          `M${p.longhair ? ear.tip : ear.cap} l${3 * k} -9 ${2 * k} 7 ${3 * k} -6 ${-4 * k} 10Z`,
          p.shadow
        )
    }

    const personaEyeDrop =
      (p.faceShape === 'highDome' || p.faceShape === 'broadDome'
        ? 10.5
        : p.faceShape === 'square'
          ? 2.0
          : p.faceShape === 'slim'
            ? 6.5
            : 0) *
      (1 - sideEar * 0.55)
    const eyeY = -2 + personaEyeDrop - s * 3 + brace * 10,
      eyeX = [
        -27.4 * (1 - s) + (34 - brace * 8.5) * s,
        27.4 * (1 - s) + (58 - brace * 9) * s
      ]
    if (view) {
      // The eye sockets sit on the front of a round skull. Their projected
      // separation follows the yaw of the face relative to the mouse.
      const middle = (eyeX[0] + eyeX[1]) / 2
      const half = (eyeX[1] - eyeX[0]) / 2
      const spacing =
        half + (27.4 * Math.cos(view.faceAngle) - half) * view.attention
      eyeX[0] = middle - spacing
      eyeX[1] = middle + spacing
    }
    const centerX = (eyeX[0] + eyeX[1]) / 2
    const eyeSpacing = p.eyeSpacing ?? 1
    const eyeSockets = []
    for (const [i, originalX] of eyeX.entries()) {
      const x = centerX + (originalX - centerX) * eyeSpacing
      const farEye = i === 1
      let f = farEye
        ? Math.max(0.29, 1 - s * 0.71)
        : 1 - 0.25 * s + 0.13 * sideEar + 0.12 * brace
      if (view) {
        const normal = farEye ? 0.23 : -0.23
        const projected =
          Math.cos(dir * view.faceAngle + normal) / Math.cos(normal)
        f += (projected - f) * view.attention
      }
      if (farEye && view?.groomTurn) f *= 1 - view.groomTurn
      if (f < 0.015) continue
      const eyeDims = p.eyeStyle
        ? {
            wide: [17.8, 12.0],
            solemn: [14.4, 9.4],
            squint: [16.6, 7.4],
            almond: [17.4, 12.0]
          }[p.eyeStyle] || [16, 11]
        : [19.8, 17]
      const ry = eyeDims[1] * (farEye ? 1 - s * 0.1 : 1) * (1 - brace * 0.06),
        rx = eyeDims[0] * f
      const socketY =
        (x - (eyeX[0] + eyeX[1]) / 2) * dir * (view?.eyeSlope || 0)
      const eyPos = eyeY + socketY - (farEye ? s * (0.65 + 2.35 * brace) : 0)
      const bow = view?.bow || 0
      const eyeSize = p.eyeSize ?? 1
      eyeSockets.push({ i, x, y: eyPos, f, rx, ry, farEye, bow, eyeSize })
      c.save()
      c.translate(x, eyPos)
      if (bow) {
        c.translate(0,20*bow)
        c.scale(1-.12*bow,1-.24*bow)
      }
      c.scale(eyeSize, eyeSize)
      // Pitch changes the socket position while an open iris stays round.
      if (view) c.scale(1, 1 / (1 + view.depth))
      const eyeTilt = p.eyeStyle
        ? p.eyeStyle === 'squint'
          ? 0
          : (farEye ? -1 : 1) * (p.eyeStyle === 'almond' ? 0.04 : 0.025) * (1 - s * 0.6)
        : (farEye ? -1 : 1) * (0.095 - 0.05 * s)
      c.rotate(eyeTilt)
      if (blink < 0.065) {
        const soft = view?.softEyes || 0
        const ink = isPersona
          ? '#413b37'
          : view?.rest
            ? blend(p.eye, p.pattern === 'solid' ? '#a9a184' : '#59413c', .90*view.rest)
            : p.eye
        path(c, `M${-rx} 1 Q0 5 ${rx} 0`, null, ink, 1.7)
        if (soft > 0) {
          // A stroked cat holds a broad, tapered crescent between the tips.
          path(
            c,
            `M${-rx} 1 Q0 ${5 - 3 * soft} ${rx} 0 Q0 ${5 + 5 * soft} ${-rx} 1Z`,
            isPersona ? '#413b37' : p.eye
          )
        }
      } else {
        c.scale(1, blink)
        const effBrace = p.eyeStyle === 'squint' ? brace * 0.28 : brace
        const lidLeft = -ry - 2 + effBrace * ry * (farEye ? 1.77 : 0.08),
          lidRight = farEye
            ? -ry - 2 + effBrace * ry * 0.22
            : lidLeft + effBrace * rx * 1.22
        if (effBrace > 0.005) {
          c.beginPath()
          c.moveTo(-rx - 2, lidLeft)
          c.lineTo(rx + 2, lidRight)
          c.lineTo(rx + 2, ry + 2)
          c.lineTo(-rx - 2, ry + 2)
          c.closePath()
          c.clip()
        }
        if (p.eyeStyle) {
          // Persona caricature eye: crisp almond/half-lidded cat-eye with tailored iris, sclera hints & lids.
          const flatTop = p.eyeStyle === 'solemn' ? -ry * 0.28 : null
          c.save()
          if (flatTop !== null) {
            c.beginPath()
            c.rect(-rx - 3, flatTop, (rx + 3) * 2, ry - flatTop + 3)
            c.clip()
          }
          if (p.eyeStyle === 'squint') {
            // Elon: exact pixel-measured v10 flat-topped D-capsule eyes spanning y=-6..+6, x=±16.6!
            const hoodPath = `M${-rx} -3.4 Q0 -4.8 ${rx} -3.4 C${rx * 0.96} ${ry * 1.12} ${-rx * 0.96} ${ry * 1.12} ${-rx} -3.4Z`
            path(c, hoodPath, '#e4e1d9', '#352c27', 2.2)
            c.save()
            c.clip(new Path2D(hoodPath))
            const px = (localLook * (5.2 - 1.5 * tracking) + 1.4 * s) * f
            const py = lookY * 2.0 + effBrace * 0.5 - 0.3
            const irx = Math.max(3.8, 12.8 * f)
            const iris = gradient(c, px, py - 6.0, px, py + 7.5, [
              [0, blend(p.eye, '#353431', 0.30)],
              [0.52, p.eye],
              [1, blend(p.eye, '#c9c8c2', 0.22)]
            ])
            ellipse(c, px, py + 0.7, irx, 7.4, iris, '#464440', 0.85)
            ellipse(c, px, py, Math.max(1.8, 4.4 * f), 3.5 - effBrace * 0.4, '#32312f')
            ellipse(
              c,
              px - 2.0 * dir * f,
              py - 0.6,
              Math.max(0.65, 1.0 * f),
              1.0,
              'rgba(220, 218, 212, 0.38)'
            )
            c.fillStyle = 'rgba(46, 39, 34, 0.18)'
            c.fillRect(-rx - 2, -6.0, (rx + 2) * 2, 3.4)
            c.restore()
            path(
              c,
              `M${-rx * 1.01} -3.4 Q0 -5.0 ${rx * 1.01} -3.4`,
              null,
              '#332b26',
              2.8
            )
          } else if (p.eyeStyle === 'almond') {
            // Demis: BIG, OPEN, BRIGHT, CUTE warm dark-brown almond eyes (quadratic control 1.9x ry = true open height!).
            const almondPath = `M${-rx} 0.5 Q0 ${-ry * 1.95} ${rx} 0.5 Q0 ${ry * 1.85} ${-rx} 0.5Z`
            path(c, almondPath, '#fcf7ef', '#3a2f2a', 1.95)
            c.save()
            c.clip(new Path2D(almondPath))
            const px = (localLook * (7.2 - 2.2 * tracking) + 1.4 * s) * f
            const py = lookY * 4.0 + brace * 1.0
            ellipse(c, px, py, Math.max(2.8, 10.6 * f), 10.5, p.eye)
            ellipse(c, px, py, Math.max(1.8, 5.6 * f), 6.4 - brace * 0.6, '#171311')
            ellipse(c, px - 2.6 * dir * f, py - 2.8, Math.max(1.1, 2.2 * f), 2.2, '#fffcf5')
            ellipse(c, px + 2.4 * dir * f, py + 2.6, Math.max(0.6, 1.0 * f), 1.0, 'rgba(255,248,236,0.75)')
            c.restore()
          } else {
            const iris = gradient(c, 0, -ry, 0, ry, [
              [0, blend(p.eye, '#2e2624', 0.14)],
              [0.55, p.eye],
              [1, blend(p.eye, '#ffffff', 0.22)]
            ])
            ellipse(c, 0, 0, rx, ry, iris, '#3a2f2a', 1.8)
            c.save()
            c.beginPath()
            c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
            c.clip()
            const px = (localLook * (7.8 - 2.4 * tracking) + 1.4 * s) * f
            const py = lookY * 4.6 + brace * 1.1 + (flatTop !== null ? 1.6 : 0)
            const prx = Math.max(
              1.5,
              (p.eyeStyle === 'wide' ? 5.6 : 4.8) * f
            )
            const pry =
              p.eyeStyle === 'wide'
                ? 7.4
                : p.eyeStyle === 'squint'
                  ? 5.2
                  : 5.8
            ellipse(c, px, py, prx, pry - brace * 0.8, '#18181b')
            ellipse(
              c,
              px - 1.7 * dir * f,
              py - 2.1,
              Math.max(0.9, 1.55 * f),
              1.55,
              '#fffaf2'
            )
            c.restore()
          }
          c.restore()
          if (flatTop !== null) {
            path(
              c,
              `M${-rx * 0.96} ${flatTop} Q0 ${flatTop - 1.1} ${rx * 0.96} ${flatTop}`,
              null,
              '#3a2f2a',
              2.15
            )
          }
          if (p.eyelid) {
            const creaseY = p.eyeStyle === 'squint' ? -6.8 : -ry - 3.6
            path(
              c,
              `M${-rx * 0.72} ${creaseY + 1.2} Q0 ${creaseY - 1.6} ${rx * 0.72} ${creaseY + 1.2}`,
              null,
              blend(headFur, '#3a2f2a', 0.52),
              1.25
            )
          }
          if (p.underEye) {
            if (p.eyeStyle === 'squint') {
              // v10's delicate short inner-lower bag crease tucked right under the inner eye corner!
              const inner = farEye ? -1 : 1
              path(
                c,
                `M${inner * rx * 0.72} ${ry * 0.96} Q${inner * rx * 0.44} ${ry * 1.38} ${inner * rx * 0.08} ${ry * 1.44}`,
                null,
                blend(headFur, '#4a4039', 0.56),
                1.35
              )
            } else {
              path(
                c,
                `M${-rx * 0.74} ${ry + 2.5} Q0 ${ry + 5.4} ${rx * 0.74} ${ry + 2.5}`,
                null,
                blend(headFur, '#4d413a', 0.62),
                1.3
              )
            }
          }
          if (p.eyeStyle === 'almond') {
            const out = farEye ? 1 : -1
            path(
              c,
              `M${out * (rx + 1.6)} ${1.2} l${out * 3.8} -1.4 M${out * (rx + 1.4)} ${3.6} l${out * 3.2} 0.9`,
              null,
              blend(headFur, '#413b37', 0.48),
              0.95
            )
          }
          if (effBrace > 0.005)
            path(
              c,
              `M${-rx - 2} ${lidLeft} L${rx + 2} ${lidRight}`,
              null,
              '#242123',
              2.1 * effBrace
            )
        } else {
          const iris = p.marking
            ? gradient(c,0,-ry,0,ry,[[0,blend(p.eye,'#4d423a',.32)],[.56,p.eye],[1,blend(p.eye,'#fff1c5',.40)]])
            : p.eye
          ellipse(c, 0, 0, rx, ry, iris)
          c.save()
          c.beginPath()
          c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
          c.clip()
          ellipse(
            c,
            (localLook * (11.5 - 3.8 * tracking) + 2 * s) * f,
            lookY * 7.2 + brace * 1.7,
            Math.max(1.5, (p.marking ? 8.1 : 6.3) * f),
            12.1 - brace * 1.2,
            '#151518'
          )
          if (!p.marking && view?.acting && blink>.4) {
            c.save()
            c.globalAlpha *= view.acting * Math.min(1, (blink-.4)*2)
            ellipse(c,(localLook*(11.5-3.8*tracking)+2*s)*f-1.8*f,lookY*7.2-4,1.8*f,1.7,'#fff7e8')
            c.restore()
          }
          if (p.marking) {
            const pupilX=(localLook * (11.5 - 3.8 * tracking) + 2 * s) * f
            ellipse(c,pupilX-2.5*f,lookY*7.2-5,2.5*f,2.4,'#fff8ed')
            ellipse(c,pupilX+2.7*f,lookY*7.2+5.2,1.1*f,1.05,'#c8d3cf')
          }
          if (brace > 0.005)
            path(
              c,
              `M${-rx - 2} ${lidLeft} L${rx + 2} ${lidRight}`,
              null,
              '#242123',
              2.1 * brace
            )
          c.restore()
        }
      }
      c.restore()
    }
    if (p.browStyle && eyeSockets.length) {
      // Expressive persona eyebrows anchored to each projected eye socket.
      const browCol = p.browColor || p.hairColor || '#413b37'
      for (const sock of eyeSockets) {
        c.save()
        c.translate(sock.x, sock.y)
        if (sock.bow) {
          c.translate(0, 20 * sock.bow)
          c.scale(1 - 0.12 * sock.bow, 1 - 0.24 * sock.bow)
        }
        c.scale(sock.eyeSize, sock.eyeSize)
        if (view) c.scale(1, 1 / (1 + view.depth))
        const k = sock.farEye ? 1 : -1
        const w = sock.rx * 1.1
        if (p.browStyle === 'calm') {
          path(c, `M${-w} -18.8 Q0 -23.5 ${w} -18.8`, null, browCol, 2.7)
        } else if (p.browStyle === 'grim') {
          // Dario: bold furrowed dark brows sitting just cleanly ABOVE his oversized round glasses rims!
          const innerY = -17.6,
            outerY = -21.8
          const leftY = k < 0 ? outerY : innerY
          const rightY = k < 0 ? innerY : outerY
          path(
            c,
            `M${-w * 1.12} ${leftY} Q0 ${(leftY + rightY) / 2 - 1.2} ${w * 1.12} ${rightY}`,
            null,
            browCol,
            4.0
          )
        } else if (p.browStyle === 'flat') {
          // Elon: exact pixel-measured v10 eyebrows (left x=-50.7..-15.7, right x=+13.3..+51.3 relative to eye center ±31.2!).
          const asym = 1 - sideEar * 0.85
          const raised = dir > 0 ? sock.farEye : !sock.farEye
          const sScale = sock.rx / 16.6
          const browInner = blend(browCol, '#6b584b', 0.42)
          c.save()
          c.scale(dir, 1)
          const browD = raised
            ? `M${-18.0 * sScale} ${-15.6 - 0.8 * asym} Q${3.8 * sScale} ${-23.5 - 3.6 * asym} ${20.2 * sScale} ${-17.2 - 1.0 * asym}`
            : `M${-19.6 * sScale} -16.4 Q${-4.5 * sScale} -24.2 ${15.6 * sScale} -14.2`
          path(c, browD, null, '#342b26', 6.0)
          path(c, browD, null, browInner, 2.6)
          c.restore()
        } else if (p.browStyle === 'soft') {
          // Demis: warm friendly arched brows cleanly lifted above his big open almond eyes!
          path(
            c,
            `M${-w * 1.02} -19.5 Q0 -25.2 ${w * 1.02} -19.5`,
            null,
            browCol,
            3.3
          )
        }
        c.restore()
      }
      if (p.browStyle === 'grim' && eyeSockets.length === 2 && sideEar < 0.7) {
        const midX = (eyeSockets[0].x + eyeSockets[1].x) / 2
        const midY = (eyeSockets[0].y + eyeSockets[1].y) / 2 - 19.6
        c.save()
        c.globalAlpha *= 1 - sideEar
        path(
          c,
          `M${midX - 2.8} ${midY - 4.8} L${midX - 2.1} ${midY + 3.6} M${midX + 2.8} ${midY - 4.8} L${midX + 2.1} ${midY + 3.6}`,
          null,
          blend(headFur, '#3a281e', 0.78),
          1.6
        )
        c.restore()
      }
    }
    if (p.glasses === 'thinRound' && eyeSockets.length) {
      // Dario's iconic oversized true-circle glasses — clean 6px bridge gap guaranteed at every yaw!
      const gColor = p.glassesColor || '#322925'
      const lenses = eyeSockets.map((sock) => {
        const radius = 22.0 * sock.eyeSize * (1 - 0.24 * sideEar)
        const lrx = radius * (sock.farEye ? Math.max(0.32, sock.f) : Math.min(1, sock.f))
        const lry = radius * (view ? 1 / (1 + view.depth) : 1)
        const ly = sock.y + (sock.bow ? 20 * sock.bow : 0) + 1.8
        return { ...sock, lrx, lry, ly }
      })
      if (lenses.length === 2) {
        const gap = 6.2
        const span = Math.abs(lenses[1].x - lenses[0].x)
        const total = lenses[0].lrx + lenses[1].lrx
        if (total > span - gap && span > gap + 4) {
          const k = (span - gap) / total
          lenses[0].lrx *= k
          lenses[1].lrx *= k
          lenses[0].lry *= Math.max(0.72, k)
          lenses[1].lry *= Math.max(0.72, k)
        }
      }
      c.save()
      if (lenses.length === 2) {
        const a = lenses[0],
          b = lenses[1]
        const bx1 = a.x + a.lrx * 0.94,
          bx2 = b.x - b.lrx * 0.94
        if (bx2 > bx1 - 1) {
          const by = (a.ly + b.ly) / 2 - 2.6
          path(
            c,
            `M${bx1} ${by} Q${(bx1 + bx2) / 2} ${by - 3.8} ${bx2} ${by}`,
            null,
            gColor,
            2.05
          )
        }
      }
      for (const l of lenses) {
        const out = l.farEye ? 1 : -1
        const armStart = l.x + out * l.lrx * 0.96
        const nearBlend = Math.min(1, Math.max(0, (sideEar - 0.2) / 0.3))
        const armEnd =
          out < 0
            ? rim[11][0] + 2 + (Math.max(rim[11][0] + 6, -12) - (rim[11][0] + 2)) * nearBlend
            : rim[1][0] - 2
        const farFade = out > 0 ? 1 - Math.min(1, Math.max(0, (sideEar - 0.15) / 0.2)) : 1
        if (farFade > 0.01 && ((out < 0 && armEnd < armStart - 2) || (out > 0 && armEnd > armStart + 2))) {
          c.save()
          c.globalAlpha *= farFade
          path(
            c,
            `M${armStart} ${l.ly - 2.6} L${armEnd} ${l.ly - 4.8}`,
            null,
            gColor,
            1.8
          )
          c.restore()
        }
        ellipse(c, l.x, l.ly, l.lrx, l.lry, 'rgba(255,255,255,0.09)', gColor, 2.05)
        c.save()
        c.globalAlpha *= 0.35
        path(
          c,
          `M${l.x - dir * l.lrx * 0.45} ${l.ly - l.lry * 0.46} L${l.x - dir * l.lrx * 0.18} ${l.ly - l.lry * 0.18}`,
          null,
          '#ffffff',
          1.6
        )
        c.restore()
      }
      c.restore()
    }
    const tabbySide = p.pattern === 'tabby' ? s : 0
    const noseX =
        (52 - 6 * brace) * s -
        4 * tabbySide -
        dir * 7.4 * cheek(15) +
        glance * (15 - 8 * jaw) +
        dir * jaw * 3.7,
      noseY =
        15 +
        (p.faceShape === 'highDome' || p.faceShape === 'broadDome'
          ? 7.5
          : p.faceShape === 'square'
            ? 2.2
            : p.faceShape === 'slim'
              ? 4.5
              : 0) *
          (1 - sideEar * 0.5) +
        s * (5 + brace * 2) -
        (9 - 6 * brace) * tabbySide +
        tracking * (3.4 - 13 * earDepth)
    if (brace > 0 && s > 0.3 && !isPersona) {
      c.save()
      c.globalAlpha *= brace * s
      path(
        c,
        `M${noseX - 23} ${noseY + 4} Q${noseX - 24} ${noseY + 16} ${noseX - 14} ${noseY + 17} Q${noseX - 5} ${noseY + 19} ${noseX - 3} ${noseY + 11} Q${noseX + 4} ${noseY + 15} ${noseX + 5} ${noseY + 8} Q${noseX + 5} ${noseY} ${noseX} ${noseY - 1} Q${noseX - 15} ${noseY - 4} ${noseX - 23} ${noseY + 4}Z`,
        p.pattern === 'tabby'
          ? blend(p.bib, '#7c746f', 0.25)
          : p.pattern === 'solid'
            ? '#ded3c0'
            : headFur,
        edge,
        1.5
      )
      path(
        c,
        `M${noseX - 21} ${noseY + 8} l7 2 M${noseX - 20} ${noseY + 12} l6 -1`,
        null,
        edge,
        1.05
      )
      c.restore()
    }
    const occlusion = Math.min(1, Math.max(0, (s - 0.64) / 0.29)) * (1 - (view?.groomTurn || 0))
    const tuck = view?.bow || 0
    c.save()
    if (tuck) {
      c.translate(0,26*tuck)
      c.scale(1,1-.22*tuck)
      c.globalAlpha *= 1-.39*tuck
    }
    if (occlusion < 1) {
      c.save()
      c.globalAlpha *= 1 - occlusion * occlusion * (3 - 2 * occlusion)
      const noseW = p.faceShape === 'square' ? 1.28 : 1
      const noseH = p.faceShape === 'square' ? 1.08 : 1
      path(
        c,
        `M${noseX - 4.8 * noseW} ${noseY} Q${noseX} ${noseY - 1.8 * noseH} ${noseX + 4.8 * noseW} ${noseY} Q${noseX + 2.8 * noseW} ${noseY + 4 * noseH} ${noseX} ${noseY + 4.8 * noseH}Z`,
        p.nose,
        isPersona ? '#382f2a' : null,
        p.faceShape === 'square' ? 1.45 : 0.95
      )
      if (p.eyeStyle === 'squint' && eyeSockets.length === 2 && sideEar < 0.6) {
        // Exact pixel-measured v10 vertical nose-bridge stroke just right of midline!
        const bridgeX = (eyeSockets[0].x + eyeSockets[1].x) / 2
        const bridgeTop = (eyeSockets[0].y + eyeSockets[1].y) / 2 - 2.0
        c.save()
        c.globalAlpha *= 1 - sideEar / 0.6
        c.translate(bridgeX, 0)
        c.scale(dir, 1)
        path(
          c,
          `M4.5 ${bridgeTop} Q4.8 ${(bridgeTop + noseY - 2.5) / 2} 5.6 ${noseY - 2.5}`,
          null,
          blend(headFur, '#3d3530', 0.68),
          1.6
        )
        c.restore()
      }
      if (p.mouthStyle && !(view?.lick > 0.05) && !(view?.acting > 0.35)) {
        const my = noseY + 13.5
        const mw = 1 - s * 0.42
        c.save()
        c.globalAlpha *= 1 - (view?.acting || 0) * 0.7
        if (p.mouthStyle === 'earnest') {
          path(c, `M${noseX - 11.5 * mw} ${my} L${noseX + 11.5 * mw} ${my}`, null, '#3a2f2a', 2.0)
          path(c, `M${noseX - 3.8 * mw} ${my + 6.0} Q${noseX} ${my + 7.2} ${noseX + 3.8 * mw} ${my + 6.0}`, null, blend(headFur, '#3a2f2a', 0.42), 1.15)
        } else if (p.mouthStyle === 'grim') {
          path(c, `M${noseX} ${noseY + 4.8} L${noseX} ${my - 1.2}`, null, '#3a2f2a', 1.45)
          path(
            c,
            `M${noseX - 12.0 * mw} ${my + 2.4} Q${noseX} ${my - 2.4} ${noseX + 12.0 * mw} ${my + 2.4}`,
            null,
            '#3a2f2a',
            2.15
          )
        } else if (p.mouthStyle === 'smirk') {
          c.save()
          c.translate(noseX, my + 5.2)
          c.scale(dir, 1)
          path(
            c,
            `M${-21.8 * mw} 2.6 Q${0} -0.2 ${20.4 * mw} -1.4`,
            null,
            '#342b26',
            2.25
          )
          path(
            c,
            `M${19.4 * mw} -6.0 Q${25.2 * mw} -1.8 ${21.2 * mw} 2.6`,
            null,
            blend(headFur, '#342b26', 0.72),
            1.65
          )
          path(
            c,
            `M${-5.8 * mw} 8.8 Q0 9.4 ${5.8 * mw} 8.8`,
            null,
            blend(headFur, '#342b26', 0.42),
            1.4
          )
          c.restore()
        } else if (p.mouthStyle === 'smile') {
          // Demis: broad, warm, radiant Nobel-laureate closed grin with clear corner dimples!
          path(
            c,
            `M${noseX - 18.0 * mw} ${my - 1.8} Q${noseX} ${my + 8.6} ${noseX + 18.0 * mw} ${my - 1.8}`,
            null,
            '#3a2f2a',
            2.15
          )
          path(
            c,
            `M${noseX - 19.2 * mw} ${my - 3.2} Q${noseX - 17.2 * mw} ${my - 0.8} ${noseX - 18.6 * mw} ${my + 1.2} M${noseX + 19.2 * mw} ${my - 3.2} Q${noseX + 17.2 * mw} ${my - 0.8} ${noseX + 18.6 * mw} ${my + 1.2}`,
            null,
            blend(headFur, '#3a2f2a', 0.58),
            1.25
          )
          path(
            c,
            `M${noseX - 4.2 * mw} ${my + 9.2} Q${noseX} ${my + 10.6} ${noseX + 4.2 * mw} ${my + 9.2}`,
            null,
            blend(headFur, '#3a2f2a', 0.4),
            1.15
          )
        }
        c.restore()
      }
      c.restore()
    }
    if (view?.acting > 0) {
      c.save()
      c.globalAlpha *= view.acting * .68
      const mouthInk=blend(p.nose,p.pattern==='solid'?'#a99a8f':'#705349',.57)
      path(c,`M${noseX} ${noseY+4} q.7 4 -1.4 6.1 q-3.8 2.7 -7 .8 M${noseX-1.4} ${noseY+10.1} q3.7 1.8 6.8 -.5`,null,mouthInk,1.12)
      c.restore()
    }
    if(view?.lick > .001) {
      const ext=view.lick * (1-(view.wash ? .22 : .75)*tuck)
      c.save()
      c.translate(noseX-2,noseY+8);c.rotate(-.17)
      path(c,`M-4 1 Q-1 3 3 1 Q${4+5*ext} ${4+12*ext} ${2+3*ext} ${4+13*ext} Q-2 ${5+12*ext} -4 1Z`,blend(p.nose,'#e9999b',.74))
      c.restore()
    }
    const whisker =
      p.faceShape === 'square'
        ? '#332c28'
        : isPersona
          ? '#4a3e37'
          : p.marking
            ? blend(p.shadow,p.bib,.52)
            : p.pattern === 'solid'
              ? '#938c7c'
              : p.pattern === 'point'
                ? '#645144'
                : p.bib
    if (elonFront > 0.001) {
      const ef = getElonFrontal()
      if (ef) {
        c.save()
        c.globalAlpha *= elonFront
        c.translate(s * 14 * (1 - sideEar), (crownDrop - 7) * 0.45 - earDepth * 12)
        c.scale(dir * (1 - 0.14 * s), 1)
        c.fillStyle = '#352c27'
        for (const wp of ef.whiskers) c.fill(wp)
        c.restore()
      }
    }
    if (elonProfile > 0.001) for (const k of [-1, 1]) {
      const opacity = k === 1 ? 1 - (2 * s - s * s) * (1 - 0.94 * tracking) : 1
      c.save()
      c.globalAlpha *=
        elonProfile *
        opacity *
        (p.marking ? 0.8 : p.faceShape === 'square' ? 0.94 : isPersona ? 0.78 : 1)
      {
        const whiskerOut = p.faceShape === 'square' ? 18 * (1 - sideEar) : 0
        const braceShift = isPersona ? 0 : brace * (24 - 15 * s)
        const start =
            noseX +
            k * (34 + whiskerOut * 0.92 - 11 * s - braceShift),
          end = noseX + k * (58 + whiskerOut * 1.15 - 2 * s),
          rootY =
            28 +
            (p.faceShape === 'square'
              ? -5.0 * (1 - sideEar * 0.5)
              : p.faceShape === 'slim'
                ? -4.5 * (1 - sideEar * 0.5)
                : isPersona
                  ? 5 * (1 - sideEar * 0.5)
                  : 0) +
            s * (-14 + (isPersona ? 4 : 9.5) * brace) +
            2 * tabbySide
        for (let j = 0; j < 3; j++) {
          const root = rootY + j * (5 - s * 2.6 + tabbySide * 3)
          const tip = rootY + j * (10 - s * 1.4) - s * 7 + tabbySide * 2
          path(
            c,
            `M${start} ${root} Q${(start + end) / 2} ${(root + tip) / 2} ${end} ${tip}`,
            null,
            whisker,
            (p.faceShape === 'square' ? 1.85 : isPersona ? 1.15 : p.marking ? 1.1 : 2) - s * 0.25
          )
        }
      }
      c.restore()
    }
    if (p.tufts && !p.marking) {
      for (const k of [-1, 1]) {
        c.save()
        c.scale(k, 1)
        path(c, 'M57 15 l11 7 -6 0 8 8 -12 -2 -5 7Z', p.fur)
        c.restore()
      }
    }

    c.restore()
    c.restore()
  }

  globalThis.PawArt = {
    cats,
    ink,
    path,
    ellipse,
    round,
    head,
    headGeometry, coatDetail,
    blend,
    gradient
  }
})()
