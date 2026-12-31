//var dpr = 1 / window.devicePixelRatio || 1 //override with 1 if text sizes are not a concern
//dpr = 2 / 3
//disabled for now, not worth bothering with


//#region UniqueArray
const UniqueArray = function () {
    const set = new Set();
    const array = [];
    this.set = set
    this.array = array
    this.add = item => {
        if (!set.has(item)) {
            set.add(item);
            array.push(item);
        }
    }
    this.remove = item => {
        if (set.delete(item)) {
            const index = array.indexOf(item);
            array.splice(index, 1);
        }
    }
}
//#endregion
//#region MM
class MM {
    static sum(iterable) {
        return iterable.reduce((s, t) => s + t, 0)
    }
    static product(iterable) {
        return iterable.reduce((s, t) => s * t, 1)
    }
    static min(iterable) {
        return iterable.reduce((s, t) => s < t ? s : t)
    }
    static max(iterable) {
        return iterable.reduce((s, t) => s > t ? s : t)
    }

    static toDP(x, dp = 3) {
        return Math.round(x * 10 ** dp) / (10 ** dp)
    }
    static midpoint(a, b) {
        return (a + b) / 2
    }

    static extendFunction(func, ext,
        extensionGoesBeforeInsteadOfAfter = false,
        returnOriginalInsteadOfExtension = false
    ) {
        if (extensionGoesBeforeInsteadOfAfter) {
            return function (...args) {
                const e = ext?.(...args)
                const f = func?.(...args)
                return returnOriginalInsteadOfExtension ? f : e
            }
        }
        return function (...args) {
            const f = func?.(...args)
            const e = ext?.(...args)
            return returnOriginalInsteadOfExtension ? f : e
        }
    }
    static extFunc = MM.extendFunction


    static pipe(value, ...fn) {
        return fn.reduce((s, t) => t(s), value)
    }

    static compose(...fn) {
        return (value) => fn.reduce((s, t) => t(s), value)
    }

    /**
     * Repeat until "good" (resolved).
     * @param {function(): Promise<any>} asyncfn
     * @param {number} [attempts=2]
     * @returns {Promise<any>}
     */
    static async rug(asyncfn, attempts = 2) {
        let lastError;
        for (let i = 0; i < attempts; i++) {
            try {
                return await asyncfn();
            } catch (err) {
                lastError = err;
            }
        }
        throw lastError || new Error("rug failed");
    }


    static dist(x, y, u, w) {
        return Math.hypot(x - u, y - w)
    }
    static distV(pos1, pos2) {
        return Math.hypot(pos1.x - pos2.x, pos1.y - pos2.y)
    }

    static drawTextSingleDepr(screen, txt, x, y, {
        font = "12px mySerif", color = "black", opacity = 0,
        textAlign = "center", textBaseline = "middle" }) {
        screen.save()
        screen.textAlign = textAlign
        screen.textBaseline = textBaseline
        screen.font = font
        screen.fillStyle = color
        screen.globalAlpha = 1 - opacity
        screen.fillText(txt, x, y)
        screen.restore()

    }

    static fillRect(screen, x, y, width, height, { color = "black", opacity = 0 } = {}) {
        screen.save()
        screen.fillStyle = color
        screen.globalAlpha = 1 - opacity
        screen.fillRect(x, y, width, height)
        screen.restore()
    }

    static drawRect(screen, x, y, width, height, { lineWidth = 3, color = "black", opacity = 0 } = {}) {
        screen.save()
        screen.globalAlpha = 1 - opacity
        screen.lineWidth = lineWidth
        screen.strokeStyle = color
        screen.strokeRect(x, y, width, height)
        screen.restore()
    }
    //#region MM.drawCircle
    static drawCircle(screen, x, y, width, { color = "black", outline = null, outline_color, opacity = 0 } = {}) {
        screen.globalAlpha = 1 - opacity
        if (color) {
            screen.beginPath()
            screen.arc(x, y, width, 0, TWOPI)
            // x, y, radius, startAngle, endAngle
            screen.fillStyle = color
            screen.fill()
        }
        if (outline) {
            screen.beginPath()
            screen.arc(x, y, width, 0, TWOPI)
            screen.strokeStyle = outline_color ?? color
            screen.lineWidth = outline
            screen.stroke()
        }
        screen.globalAlpha = 1
    }
    //#endregion
    //#region MM.drawEllipse
    static drawEllipse(ctx, x, y, rX, rY, { color = "black", outline = null, outline_color, opacity = 0 } = {}) {
        ctx.globalAlpha = 1 - opacity
        if (color) {
            ctx.beginPath()
            ctx.ellipse(x, y, rX, rY, 0, 0, TWOPI) // x, y, radiusX, radiusY, rotation, startAngle, endAngle
            ctx.fillStyle = color
            ctx.fill()
        }
        if (outline) {
            ctx.beginPath()
            ctx.ellipse(x, y, rX, rY, 0, 0, TWOPI) // x, y, radiusX, radiusY, rotation, startAngle, endAngle
            ctx.strokeStyle = outline_color ?? color
            ctx.lineWidth = outline
            ctx.stroke()
        }
        ctx.globalAlpha = 1
    }
    //#endregion
    //#region MM.drawEllipseOnRect
    static drawEllipseOnRect(ctx, rect, { coeff = 0.7, gentleSin = 1, color = null, outline = 5, outline_color = "blue", opacity = 0 } = {}) {
        MM.drawEllipse(ctx,
            rect.centerX, rect.centerY,
            rect.width * coeff * gentleSin,
            rect.height * coeff * gentleSin,
            { color, outline, outline_color, opacity }
        )
    }
    //#endregion
    //#region MM.drawLine
    static drawLine(ctx, x, y, u, w, { color = "black", width = 5 } = {}) {
        //ctx.save()
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(u, w)
        ctx.stroke()
        //ctx.restore()
    }
    //#endregion
    static drawLinePos(ctx, pt1, pt2, { color = "black", width = 5 } = {}) {
        MM.drawLine(ctx, pt1.x, pt1.y, pt2.x, pt2.y, { color, width })
    }
    //#region drawArrow
    /**@param {RenderingContext} ctx  */
    static drawArrow(ctx, x, y, u, w, { color = "black", width = 5, size = 10,
        txt = null, fontSize = 32, textSideFactor = 0.4
    } = {}) {
        ctx.strokeStyle = color
        ctx.fillStyle = color
        ctx.lineWidth = width
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(u - (u - x) * .025, w - (w - y) * .025) //let some% off so it does not reach beyond the triangle
        ctx.stroke()
        const angle = Math.atan2(w - y, u - x)
        ctx.beginPath()
        ctx.moveTo(u, w)
        ctx.lineTo(
            u - size * Math.cos(angle - Math.PI / 6),
            w - size * Math.sin(angle - Math.PI / 6)
        )
        ctx.lineTo(
            u - size * Math.cos(angle + Math.PI / 6),
            w - size * Math.sin(angle + Math.PI / 6)
        )
        ctx.closePath()
        ctx.fill()
        if (txt) {
            ctx.textAlign = "center"
            ctx.textBaseline = "middle"
            ctx.font = `${fontSize}px mySerif`
            const halfDistVector = [u - x, w - y].map(u => u / 2)
            const rotated = [halfDistVector[1], -halfDistVector[0]].map(u => u * 2 * textSideFactor)
            ctx.fillText(txt, halfDistVector[0] + rotated[0] + x, halfDistVector[1] + rotated[1] + y)
        }
    }
    //#endregion


    //#region MM.drawRoundedRect
    static drawRoundedRect(ctx, x, y, width, height, radius, { color = "black", outline = null, outline_color, opacity = 0 } = {}) {
        ctx.globalAlpha = 1 - opacity
        const drawPath = () => {
            ctx.beginPath()
            ctx.moveTo(x + radius, y)
            ctx.lineTo(x + width - radius, y)
            ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
            ctx.lineTo(x + width, y + height - radius)
            ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
            ctx.lineTo(x + radius, y + height)
            ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
            ctx.lineTo(x, y + radius)
            ctx.quadraticCurveTo(x, y, x + radius, y)
            ctx.closePath()
        }
        if (color) {
            drawPath()
            ctx.fillStyle = color
            ctx.fill()
        }
        if (outline) {
            drawPath()
            ctx.strokeStyle = outline_color ?? color
            ctx.lineWidth = outline
            ctx.stroke()
        }
        ctx.globalAlpha = 1
    }
    //#endregion
    //#region MM.drawPolyLine
    static drawPolyLine(screen, xArr, yArr, { color = "blank", width = 4, offsetX = 0, offsetY = 0 } = {}) {
        if (xArr.length != yArr.length) { throw "drawPolyLine length mismatch" }
        screen.save()
        screen.translate(offsetX, offsetY)
        screen.beginPath()
        screen.strokeStyle = color
        screen.lineWidth = width
        for (let i = 0; i < xArr.length - 1; i++) {
            screen.moveTo(xArr[i], yArr[i])
            screen.lineTo(xArr[i + 1], yArr[i + 1])
        }
        screen.stroke()
        screen.restore()
    }
    //#endregion
    static coordToPlotScreenInternalPos(x, y, minX, maxX, minY, maxY, rect) {
        const drawX = (x - minX) / (maxX - minX) * rect.width
        const drawY = (1 - (y - minY) / (maxY - minY)) * rect.height
        return { x: drawX, y: drawY }
    }

    //#region MM.plot
    /**@param {Rect} rect @param {CanvasRenderingContext2D} screen*/
    static plot(screen, func, minX, maxX, minY, maxY, rect, {
        density, color = "black", width = 3,
        show_axes = true, axes_color = "plum", axes_width = 3,
        show_axes_labels = true, axes_labels_font = "24px mySerif",
        show_dotting = true, dottingDistance = [1, 1], show_grid = true, grid_width = 1, grid_color = "lightgray",
        opacity = 0
    } = {}) {
        density ??= rect.width
        if (show_grid || show_dotting || show_axes_labels) {
            screen.font = axes_labels_font
            const [dX, dY] = dottingDistance //distance in each direction
            for (let i = Math.trunc(minX / dX) * dX; i <= maxX; i += dX) {
                let { x, y } = MM.coordToPlotScreenInternalPos(i, 0, minX, maxX, minY, maxY, rect)
                show_grid && MM.drawLine(screen, x, 0, x, rect.height, { color: grid_color, width: grid_width })
                show_dotting && MM.drawCircle(screen, x, y, axes_width * 1.6, { color: axes_color })
                show_axes_labels && i != 0 && (screen.fillStyle = axes_color, screen.fillText(i, x - 10, y + 24))
            }
            for (let j = Math.trunc(minY / dY) * dY; j <= maxY; j += dY) {
                let { x, y } = MM.coordToPlotScreenInternalPos(0, j, minX, maxX, minY, maxY, rect)
                show_grid && MM.drawLine(screen, 0, y, rect.width, y, { color: grid_color, width: grid_width })
                show_dotting && MM.drawCircle(screen, x, y, axes_width * 1.6, { color: axes_color })
                show_axes_labels && j != 0 && (screen.fillStyle = axes_color, screen.fillText(j, x + 10, y + 6))
            }

        }
        if (show_axes) {
            if (minY <= 0 && maxY >= 0) {
                const axPos = rect.y + (maxY / (maxY - minY)) * rect.height
                MM.drawLine(screen, rect.left, axPos, rect.right, axPos, { color: axes_color, width: axes_width })
            }
            if (minX <= 0 && maxX >= 0) {
                const axPos = rect.x - (minX / (maxX - minX)) * rect.width
                MM.drawLine(screen, axPos, rect.top, axPos, rect.bottom, { color: axes_color, width: axes_width })
            }
        }

        //drawing the curve, but not its vertical asymptotes
        if (func) {
            screen.save()
            if (opacity) screen.globalAlpha = 1 - opacity
            screen.translate(rect.x, rect.y)
            screen.beginPath()
            screen.strokeStyle = color
            screen.lineWidth = width
            let prevDrawY = 1
            for (let i = 0; i <= density; i++) {
                const t = i / density
                const valX = minX + t * (maxX - minX)
                const valY = func(valX)
                const drawX = t * rect.width
                const drawY = rect.height - (valY - minY) / (maxY - minY) * rect.height
                const asympControl = (prevDrawY < 0 && drawY > rect.height) || (prevDrawY > rect.height && drawY < 0)
                if (!asympControl) {
                    screen.lineTo(drawX, drawY)
                } else {
                    screen.stroke()
                    screen.moveTo(drawX, drawY)
                    screen.beginPath()
                }
                prevDrawY = drawY
            }
            screen.stroke()
            screen.restore()
        }
    }
    //#endregion

    //#region MM.drawText
    static drawText(screen, txtorarr, rect, {
        fontSize = 12, font = "mySerif", color = "black", opacity = 0,
        textAlign = "center", textBaseline = "middle", fontEmphasis = "",
        spacing = 1.2
        //"center left", "middle top" defined only
    } = {}) {
        screen.save()
        // fontSize /= window.devicePixelRatio || 1
        // fontSize /= game?.mouser?.scaleX || 1
        screen.textAlign = textAlign
        const drawTextStartX = textAlign == "left" ? rect.x : textAlign == "center" ? (rect.x + rect.width / 2) : rect.x + rect.width
        screen.textBaseline = textBaseline
        //const f = font.split("px")
        //font = `${Math.round(f[0] * dpr)}px${f.slice(1)}`
        screen.font = `${fontEmphasis} ${fontSize}px ${font}`
        screen.fillStyle = color
        screen.globalAlpha = 1 - opacity

        const lines = Array.isArray(txtorarr) ? txtorarr : `${txtorarr}`.split("\n")
        const h = rect.height / lines.length
        for (let i = 0; i < lines.length; i++) {
            const y = textBaseline === "middle" ? (i + .5) * h : i * fontSize * spacing
            screen.fillText(lines[i], drawTextStartX, rect.y + y)
        }
        screen.restore()
    }
    //#endregion

    /**
     * 
     * @static
     * @param {CanvasRenderingContext2D} screen 
     * @param {[text:string, color:string]} textArrWithColor 
     * @param {Rect} rect 
     * @param {{ fontSize?: number; font?: string; fontEmphasis?: string; }} [param0={}] 
     * @param {number} [param0.fontSize=12] 
     * @param {string} [param0.font="mySerif"] 
     * @param {string} [param0.fontEmphasis=""] 
     */
    static drawTextColored(screen, textArrWithColor, rect,
        { fontSize = 12, font = "mySerif", fontEmphasis = "" } = {}) {
        screen.save()
        screen.textAlign = "center"
        screen.textBaseline = "middle"
        screen.font = `${fontEmphasis} ${fontSize}px ${font}`
        if (typeof textArrWithColor === 'string') textArrWithColor = [[textArrWithColor]]
        let totalWidth = 0
        for (const [text] of textArrWithColor) {
            totalWidth += screen.measureText(text).width
        }
        let x = rect.centerX - totalWidth / 2
        const y = rect.centerY
        for (const [text, color] of textArrWithColor) {
            screen.fillStyle = color || "black"
            screen.fillText(text, x + screen.measureText(text).width / 2, y)
            x += screen.measureText(text).width
        }
        screen.restore()
    }

    //#region MM.drawImage
    /*drawImage(image, dx, dy)
    drawImage(image, dx, dy, dWidth, dHeight)
    drawImage(image, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight)*/
    static drawImage(screen, img, rect, opacity = 0, rad = 0, imgScale = 0) {
        if (!img || img.naturalWidth === 0 || img.naturalHeight === 0) {
            return // Silently skip broken images for Safari
        }
        if (opacity) { screen.save(); screen.globalAlpha = 1 - opacity }
        let { width, height } = img
        if (!imgScale) {//fit within automatically
            width = width * rect.height / height
            height = rect.height
            if (width > rect.width) {
                height = height * rect.width / width
                width = rect.width
            }
        } else if (imgScale != 1) {
            width *= imgScale
            height *= imgScale
        }
        screen.drawImage(img,
            rect.x + (rect.width - width) / 2,
            rect.y + (rect.height - height) / 2,
            width, height
        )
        opacity && screen.restore()
    }
    //#endregion
    //#region MM.drawRotated
    /**
     * @param {RenderingContext} screen 
     * @param {Object} obj - must have a center.x center.y
     * @param {number} rad 
     * @param {Function} drawFunc 
     * @param {Function[]} drawFuncArgs - screen is included by default
     */
    static drawRotated(screen, obj, rad, drawFunc, drawFuncArgs = []) {
        //obj needs to have a center
        MM.require(obj, "center")
        screen.save()
        const { x: cx, y: cy } = obj.center
        const { x: nx, y: ny } = MM.rotatePointAroundOrigin(cx, cy, rad)
        const [diffx, diffy] = [cx - nx, cy - ny]
        screen.translate(diffx, diffy)
        screen.rotate(rad)
        if (drawFunc == undefined) {
            drawFunc.apply(obj, screen, ...drawFuncArgs)
        } else {
            obj.draw(screen)
        }
        screen.restore()
    }
    //#endregion


    static RotateContext(screen, rad, x, y) {
        const [c, s] = [Math.cos(rad), Math.sin(rad)]
        screen.translate(x - x * c + y * s, y - x * s - y * c)
        screen.rotate(rad)

    }

    static between(x, bound1, bound2) {
        return (x < bound1) != (x < bound2) || x == bound1 || x == bound2
    }

    static boundWithin(x, min, max) {
        let ret = x < min ? min : x
        ret = x > max ? max : ret
        return ret
    }
    static clamp(x, minXAllowed, maxXAllowed) {
        return x < minXAllowed ? minXAllowed : x > maxXAllowed ? maxXAllowed : x
    }

    static isNearInteger(x, tolerance = 0.01) {
        const distance = Math.abs(x % 1)
        return distance <= tolerance || distance >= (1 - tolerance)
    }

    static nearestInteger(x) {
        return Math.round(x)
    }

    static transpose(matrix) {
        return matrix.map((row, i) => row.map((_, j) => matrix[j][i]))
    }

    static transposeArray(matrix) {
        return matrix[0].map((_, col) => matrix.map(row => row[col]))
    }

    static transposeArrayStringPadded(matrix, padding = "") {
        const maxLen = Math.max(...matrix.map(row => row.length))
        const result = []
        for (let col = 0; col < maxLen; col++) {
            const newRow = []
            for (let row = 0; row < matrix.length; row++) {
                newRow.push(matrix[row][col] ?? padding)
            }
            result.push(newRow)
        }
        return result
    }

    static gcd(a, b) {
        while (b !== 0) [a, b] = [b, a % b]
        return Math.abs(a)
    }
    static lcm(a, b) {
        return Math.abs(a / this.gcd(a, b) * b)
    }
    static totient(n) {
        MM.rangeArr(1, n + 1).filter(x => this.gcd(x, n) == 1).length
    }
    static fact(n) {
        //if (n == 0 || n == 1) return 1
        return this.range(1, n + 1).reduce((s, t) => s * t, 1)
    }
    static binom(n, k) {
        return Array.from({ length: k }, (_, i) => i).reduce((s, t) => s * (n - t) / (t + 1), 1)
    }
    static smallestPrimeFactor(n) { //unoptimized and not using BigInt
        if (!Number.isFinite(n)) throw "can't factorize non-numbers"
        for (let j = 2; j <= n; j++) {
            if (!(n % j)) return j
        }
    }
    static isPrime(n) {
        return n == this.smallestPrimeFactor(n)
    }
    static primeFactorization(n) {
        const ret = []
        while (n >= 2) {
            let spf = this.smallestPrimeFactor(n)
            do {
                ret.push(spf)
                n /= spf
            } while (!(n % spf))
        }
        return ret
    }
    /**@param {number} upto - Returns an array of all primes up to a number.  */
    static primes(upto = 999) {
        // const a = this.primesGen(upto)
        // return a.reduce((s, t, i) => (t && s.push(i), s), [])
        return Array.from(this.primesGen(upto))
    }

    /**@param {number} upto */
    static * primesGen(upto = 999) {
        const a = new Uint8Array(upto + 1).fill(1)
        a[0] = a[1] = 0
        for (let i = 2; i < upto + 1; i++) {
            if (a[i]) {
                let j = i
                while (j < upto + 1) {
                    j += i
                    a[j] = 0
                }
            }
        }
        for (let i = 0; i < upto + 1; i++) {
            if (a[i]) yield i
        }
    }

    static factoredUpTo(n) {
        const a = Array(n + 1).fill().map(x => [])
        a[1] = [1]
        for (let i = 2; i < a.length; i++) {
            if (a[i].length == 0) {
                for (let k = 1; i ** k < a.length; k++) {
                    for (let j = i ** k; j < a.length; j += i ** k) {
                        a[j].push(i)
                    }
                }
            }
        }
        return a
    }

    static countOccurences(arrOrGen) {
        return arrOrGen.reduce((s, t) => (s[t] ??= 0, s[t]++, s), {})
    }

    static divisors(n) { //grossly unpotimized but whatevs
        if (n <= 0) return []
        const ret = []
        for (let d = 1; d <= n; d++) {
            if (!(n % d)) ret.push(d)
        }
        return ret
    }

    static * fibonacci() {
        yield 0n
        let [a, b] = [0n, 1n]
        while (true) {
            yield b
            const next = a + b
            a = b
            b = next
        }
    }



    static random(min, max) {
        return Math.random() * (max - min) + min
    }

    static randomIndex(maxExclusive) {
        return Math.floor(maxExclusive * Math.random())
    }

    static randomInt(min, maxInclusive) {
        maxInclusive += 1
        return Math.floor(Math.random() * (maxInclusive - min) + min)
    }

    static randomID() {
        return Math.random().toString(36).substring(2, 10)
    }

    static randomColor(min = 50, max = 250) {
        return `rgb(${Math.random() * (max - min) + min},${Math.random() * (max - min) + min},${Math.random() * (max - min) + min})`
    }

    static namedColorToRGB(colorName) {
        console.log("This function is expensive, do not call it in a hot loop.")
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = colorName
        ctx.fillRect(0, 0, 1, 1)
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
        canvas.remove()
        return [r, g, b]
    }

    static sigmoid(x) {
        return 1 / (1 + Math.exp(-x))
    }

    static ReLU(x) {
        return x > -0 ? x : 0
    }

    static randomArray(length) {
        return Array(length).fill().map(Math.random).map(x => x - 0.5)
        // return Array(length).fill().map(Math.random)
    }

    static randomMatrix(rows, columns) {
        return Array(rows).fill().map(() => MM.randomArray(columns))
    }

    static matrixTimesVector(matrix, vector) {
        return matrix.map(row => row.reduce((sum, val, j) => sum + val * vector[j], 0))
    }

    static vectorPlusVector(v, w) {
        return v.map((x, i) => x + w[i])
    }


    static vectorMinusVector(v, w) {
        return v.map((x, i) => x - w[i])
    }

    static matrixLinearCombination(a, mat1, b, mat2) {
        return mat1.map((row, i) => row.map((_, j) => a * mat1[i][j] + b * mat2[i][j]))
    }

    static vectorLinearCombination(a, v, b, w) {
        return v.map((_, i) => a * v[i] + b * w[i])
    }
    /**
     * - Call a function each time over the given range.
     * - Returns the array of outputs Python-like.
     * - Can iterate backwards.
     * @overload
     * @param {number} startIndex 
     * @param {Function} function
     * @returns {Array<any>}
     * 
     * @overload
     * @param {number} startIndex
     * @param {number} endIndexExclusive
     * @param {Function} function
     * @returns {Array<any>}
     */
    static forr(startIndex, funcOrEndIndex, funcIfEndIndex) {
        let start, end, func
        if (funcIfEndIndex) {
            [start, end, func] = [startIndex, funcOrEndIndex, funcIfEndIndex]
        } else {
            [start, end, func] = [0, startIndex, funcOrEndIndex]
        }
        const step = start < end ? 1 : -1
        const ret = []
        for (let i = start; i < end; i += step) {
            ret.push(func(i))
        }
        return ret
    }
    /**
     * - Lazy evaluation over a range. 
     * - Returns a generator.
     * - ...which does not execute before consumed.
     * - Can iterate backwards.
     * @overload
     * @param {number} startIndex 
     * @param {Function} function
     * @returns {Generator}
     * 
     * @overload
     * @param {number} startIndex
     * @param {number} endIndexExclusive
     * @param {Function} function
     * @returns {Generator}
     */
    static * forrGenerator(startIndex, funcOrEndIndex, funcIfEndIndex) {
        let start, end, func
        if (funcIfEndIndex) {
            [start, end, func] = [startIndex, funcOrEndIndex, funcIfEndIndex]
        } else {
            [start, end, func] = [0, startIndex, funcOrEndIndex]
        }
        const step = start < end ? 1 : -1
        const ret = []
        for (let i = start; i < end; i += step) {
            yield func(i)
        }
    }




    /**
     * @param {Array} arr - Array to choose from
     * @param {number} [num]
     * @returns {Object|Array} - By default returns an element, but if num is given, returns array. */
    static choice(arr, num = null) {
        if (num) {
            return MM.shuffle(arr).slice(0, num)
        } else {
            return arr.at(Math.floor(Math.random() * arr.length))
        }
    }

    static randomIndexByWeight(weights) {
        if (!Array.isArray(weights) || weights.length == 0) {
            console.error(weights)
            throw "Invalid weights"
        }
        const totalWeight = MM.sum(weights)
        const selectAfter = Math.random() * totalWeight
        let weightSoFar = 0
        for (let i = 0; ; i++) {
            weightSoFar += weights[i]
            if (weightSoFar >= selectAfter) return i
        }
        throw "what?"
    }

    static shuffle(arr) {
        return [...arr].sort(() => Math.random() - .5)
    }

    static putAsFirst(item, arr) {
        return [item, ...(arr.filter(x => x !== item))]
    }

    static putAsLast(item, arr) {
        return [...(arr.filter(x => x !== item)), item]
    }

    static insert(arr, item, start = null, end = null) {
        if (arr.length == 0) {
            return []
        }
        const ret = []
        start != null ? ret.push(start) : null
        ret.push(arr[0])
        for (let i = 1; i < arr.length; i++) {
            ret.push(item)
            ret.push(arr[i])
        }
        end != null ? ret.push(end) : null
        return ret

    }

    static require(obj, propertyNamesWithSpace) {
        for (const name of propertyNamesWithSpace.split(" ")) {
            if (obj[name] === undefined) {
                console.log({
                    propertyNamesWithSpace,
                    name,
                    obj
                })
                console.error("require failed", obj, propertyNamesWithSpace)
                throw new Error("require failed")
            }
        }
    }
    static requireEither(obj, props1, props2) {
        if (props1.split(" ").some(x => obj[x] === undefined) && props2.split(" ").some(x => obj[x] === undefined)) {
            console.log({
                obj,
                props1,
                props2
            })
            console.error("requireEither failed", obj, propertyNamesWithSpace)
            throw new Error("requireEither failed")
        }
    }

    static * zip(...iterables) {
        const generators = iterables.map(this.toGenerator)
        let items
        while (true) {
            items = generators.map(x => x.next())
            if (items.some(x => x.done)) return
            yield items.map(x => x.value)
        }
    }

    static monkeyPatchGetter(obj, propertyString, func) {
        Object.defineProperty(obj, propertyString, { get() { return func(obj) } })
    }

    static monkeyPatchPrivate(obj, propertyString, { on_change = null, on_set = null, on_get = null, on_change_before = null } = {}) {
        obj["_" + propertyString] = obj[propertyString]
        Object.defineProperty(obj, propertyString,
            {
                get() { on_get?.(); return this["_" + propertyString] },
                set(v) {
                    on_set?.(v, this["_" + propertyString]);
                    if (this["_" + propertyString] !== v) {
                        on_change_before?.(v, this["_" + propertyString])
                        this["_" + propertyString] = v
                        on_change?.(v, this["_" + propertyString])
                    }
                }
            })
    }

    static reshape(arr, columnsWidth) {
        let ret = []
        for (let i = 0; i < arr.length; i += columnsWidth) {
            ret.push(arr.slice(i, i + columnsWidth))
        }
        return ret
    }

    static IJtoK(i, j, width) {
        return j * width + i
    }

    static KtoIJ(k, width) {
        return [k % width, k / width | 0]
    }

    static mapNested(arr, func) {  //maps the elements of elements
        return arr.map(x => x.map(func))
    }
    /**
     * Returns a generator of all integers from 0 (or start) to exclusive end.
     * @overload 
     * @param {number} endExclusive
     * @returns {Generator<number>}
     * @overload
     * @param {number} start 
     * @param {number} endExclusive
     * @returns {Generator<number>}
     */
    static * range(startOrEnd, endExclusive = null) {
        const [start, stop] = endExclusive !== null ? [startOrEnd, endExclusive] : [0, startOrEnd]
        for (let i = start; i < stop; i++) {
            yield i
        }
    }
    static rangeArr(startOrEnd, endExclusive = null) {
        const [start, stop] = endExclusive !== null ? [startOrEnd, endExclusive] : [0, startOrEnd]
        return Array.from({ length: stop - start }, (_, i) => i + start)
    }
    static factArr(n) {
        //if (n == 0 || n == 1) return 1
        return MM.rangeArr(1, n + 1).reduce((s, t) => s * t, 1)
    }

    /**
    * Returns a generator of all integers from 0 (or start) to exclusive end.
    * @overload 
    * @param {number} endExclusive
    * @returns {Array<number>}
    * @overload
    * @param {number} start 
    * @param {number} endExclusive
    * @returns {Array<number>}
    */
    static indices(startOrEnd, endExlusive = null) {
        const [start, end] = endExlusive !== null ? [startOrEnd, endExlusive] : [0, startOrEnd]
        return Array.from({ length: end - start }, (_, i) => start + i)
    }
    /**@param {Iterable} iterable - Converts an iterable to a generator.*/
    static * toGenerator(iterable) {
        yield* iterable //whatever this is is super neat
    }
    /**
     * @param {Array | Generator} arrayOrGenerator 
     * @param {number} windowSize 
     */
    static * sliding_window(arrayOrGenerator, windowSize) {
        const generator = this.toGenerator(arrayOrGenerator)
        const window = Array.from({ length: windowSize }, x => generator.next().value)
        yield [].concat(window)
        for (let item of generator) {
            window.shift()
            window.push(item)
            yield [].concat(window)
        }
    }

    static scan(arrayOrGenerator, predicate, defaultValue) {
        const generator = arrayOrGenerator[Symbol.iterator]()
        const acc = []
        let i = 0
        let latest = null
        for (let item of generator) {
            if (i === 0 && defaultValue !== undefined) latest = defaultValue
            latest = predicate(latest, item, i, arrayOrGenerator)
            acc.push(latest)
            i++
        }
        return acc
    }

    /**
     * Performant permutations of a string.
     * Thank you DeepSeek.
     * @param {String} str
     * @param {number} k - defaults to full string length
     */
    static * permutationsStr(str, k) {
        k ??= str.length
        if (k <= 0 || k > str.length) return;
        const hasDuplicates = new Set(str).size < str.length;
        if (hasDuplicates) {
            const freqMap = new Map();
            for (const char of str) freqMap.set(char, (freqMap.get(char) || 0) + 1);
            const chars = [...freqMap.keys()].sort();
            const counts = chars.map(c => freqMap.get(c));
            const stack = [['', [...counts], 0]];
            while (stack.length) {
                const [current, remainingCounts, length] = stack.pop();

                if (length === k) {
                    yield current;
                    continue;
                }
                for (let i = chars.length - 1; i >= 0; i--) {
                    if (remainingCounts[i] > 0) {
                        const newCounts = [...remainingCounts];
                        newCounts[i]--;
                        stack.push([current + chars[i], newCounts, length + 1]);
                    }
                }
            }
        } else {
            const n = str.length;
            const chars = [...str].sort();
            if (k === n) {
                yield chars.join('');
                while (true) {
                    let i = n - 2;
                    while (i >= 0 && chars[i] >= chars[i + 1]) i--;
                    if (i < 0) break;
                    let j = n - 1;
                    while (chars[j] <= chars[i]) j--;
                    [chars[i], chars[j]] = [chars[j], chars[i]];
                    let left = i + 1, right = n - 1;
                    while (left < right) {
                        [chars[left], chars[right]] = [chars[right], chars[left]];
                        left++;
                        right--;
                    }
                    yield chars.join('');
                }
            } else {
                const stack = [];
                const result = new Array(k);
                stack.push([0, 0]); // [position in result, start index]
                while (stack.length) {
                    const [pos, start] = stack.pop();
                    if (pos === k) {
                        // Permute the selected indices
                        const selected = result.map(i => str[i]);
                        const permStack = [['', [...selected]]];
                        while (permStack.length) {
                            const [current, remaining] = permStack.pop();
                            if (remaining.length === 0) {
                                yield current;
                                continue;
                            }
                            for (let i = remaining.length - 1; i >= 0; i--) {
                                const newRemaining = [...remaining];
                                newRemaining.splice(i, 1);
                                permStack.push([current + remaining[i], newRemaining]);
                            }
                        }
                        continue;
                    }
                    for (let i = n - 1; i >= start; i--) {
                        result[pos] = i;
                        stack.push([pos + 1, i + 1]);
                    }
                }
            }
        }
    }


    static * permutationsArr(arr, k) {
        const n = arr.length;
        k ??= n
        if (k > n) throw "Can't return a subset greater than itself"
        const indices = Array.from({ length: k }, (_, i) => i);
        const cycles = Array.from({ length: k }, (_, i) => n - i);
        yield indices.map(i => arr[i]);
        while (true) {
            let i = k - 1;
            while (i >= 0) {
                cycles[i]--;
                if (cycles[i] === 0) {
                    const temp = indices[i];
                    for (let j = i; j < n - 1; j++) indices[j] = indices[j + 1];
                    indices[n - 1] = temp;
                    cycles[i] = n - i;
                    i--;
                } else {
                    const j = cycles[i];
                    [indices[i], indices[n - j]] = [indices[n - j], indices[i]];
                    yield indices.slice(0, k).map(idx => arr[idx]);
                    break;
                }
            }
            if (i < 0) break;
        }
    }
    /**@deprecated */
    static * permutationsRecursiveDepr(arr, nrWanted, c = [], u = new Set()) {
        if (nrWanted === 0) yield c;
        else for (const [i, v] of arr.entries())
            if (!u.has(i) && nrWanted > 0)
                yield* this.permutationsRecursiveDepr(arr, nrWanted - 1, [...c, v], new Set([...u, i]));
    }
    /**
     * Performant combinations of a string.
     * Thank you DeepSeek.
     * @param {String} str
     * @param {number} k - defaults to full string length
     */

    static * combinationsStr(str, k) {
        k ??= str.length
        if (k <= 0 || k > str.length) return;
        const seen = new Set();
        const chars = [...str].sort();
        const stack = [[[], 0]];
        while (stack.length) {
            const [current, start] = stack.pop();
            if (current.length === k) {
                const combo = current.join('');
                if (!seen.has(combo)) {
                    seen.add(combo);
                    yield combo;
                }
                continue;
            }
            for (let i = start; i < chars.length; i++) {
                stack.push([[...current, chars[i]], i + 1]);
            }
        }
    }
    static * combinationsArr(arr, k) {
        const n = arr.length;
        k ??= n
        if (k > n) throw "Can't return a subset greater than itself"
        const indices = Array.from({ length: k }, (_, i) => i);
        yield indices.map(i => arr[i]);
        while (true) {
            let i = k - 1;
            while (i >= 0 && indices[i] === n - k + i) {
                i--;
            }
            if (i < 0) break;
            indices[i]++;
            for (let j = i + 1; j < k; j++) {
                indices[j] = indices[j - 1] + 1;
            }

            yield indices.map(idx => arr[idx]);
        }
    }
    /**@deprecated */
    static * combinationsRecursiveDepr(arr, nrWanted, start = 0, current = []) {
        if (nrWanted === 0) {
            yield [...current];
            return;
        }
        for (let i = start; i <= arr.length - nrWanted; i++) {
            current.push(arr[i]);
            yield* this.combinationsRecursiveDepr(arr, nrWanted - 1, i + 1, current);
            current.pop();
        }
    }

    static * partitions(n, max = n, current = []) {
        if (n === 0) yield [...current];
        else for (let i = Math.min(max, n); i >= 1; i--) {
            current.push(i);
            yield* MM.partitions(n - i, i, current);
            current.pop();
        }
    }

    static * powerset(arr) {
        for (let mask = 0; mask < (1 << arr.length); mask++) {
            yield arr.filter((_, i) => mask & (1 << i));
        }
    }
    /**@param {...(Array | Generator)} arrays  */
    static * cartesianProduct(...arrays) {
        const n = arrays.length
        if (!n) { yield []; return }
        arrays = arrays.map(x => Array.from(x))
        const p = arrays.map(b => b.length)
        const i = new Array(n).fill(0)
        while (1) {
            const r = new Array(n)
            for (let j = 0; j < n; j++) r[j] = arrays[j][i[j]]
            yield r
            let j = n - 1
            for (; j >= 0; j--) {
                if (++i[j] < p[j]) break
                i[j] = 0
            }
            if (j < 0) break
        }
    }

    /**@deprecated */
    static * cartesianProductRecursiveDepr(...arrays) {
        if (arrays.length === 0) yield [];
        else {
            const [first, ...rest] = arrays;
            for (const item of first) {
                for (const product of this.cartesianProduct(...rest)) {
                    yield [item, ...product];
                }
            }
        }
    }
    /**Cycle through arrays or iterators infinitely. */
    static * cycle(...iters) {
        const values = iters.flatMap(x => [...x])
        let index = 0
        while (true) {
            yield values[index]
            index++
            if (index == values.length) index = 0
        }


    }
    /**Concatenate iterators */
    static * concat(...iters) {
        for (let iter of iters) for (let i of iter) yield i
    }
    /** - Poor man's islice. */
    static * slice(generator, startIndex, endIndex = null) {
        generator = this.toGenerator(generator)
        let i = 0
        while (i < startIndex) (generator.next(), i++)
        while (endIndex === null || i < endIndex) {
            const { value, done } = generator.next()
            if (done) return
            yield value
            i++
        }
    }
    /**Count from start=0 to infinity */
    static * count(start = 0) {
        while (true) yield start++
    }

    /**
     * - Returns arrays. For a generator approach, use MM.combinations 
     * @returns {Array<Array>}
    */
    static pairs(arr) {
        return arr.flatMap((u, i) => arr.slice(i + 1).map(w => [w, u]))
    }


    static rotatePointAroundOrigin(x, y, rad) {
        const [c, s] = [Math.cos(rad), Math.sin(rad)]
        return {
            x: x * c - y * s,
            y: x * s + y * c
        }
    }

    static rotatePointAroundPoint(x, y, a, b, rad) {
        const [dx, dy] = [x - a, y - b]
        const r = this.rotatePointAroundOrigin(dx, dy, rad)
        return ({
            x: r.x + a,
            y: r.y + b
        })
    }

    static rotateCenterAroundPoint(u, w, rad, alsoAdjustFacing = false) { //TODO: finish
        if (alsoAdjustFacing) { this.rad += rad }
        this.centeratV(MM.rotatePointAroundPoint(this.cx, this.cy, u, w, rad))
    }



    /** @returns {boolean} */
    static collideLineLine(x, y, u, w, a, b, c, d) {
        const den = (x - u) * (b - d) - (y - w) * (a - c)
        if (den === 0) return false
        const t = ((x - a) * (b - d) - (y - b) * (a - c)) / den
        const s = -((x - u) * (y - b) - (y - w) * (x - a)) / den
        return t >= 0 && t <= 1 && s >= 0 && s <= 1
    }

    /** @returns {{collide: boolean, x: number, y: number}} */
    static collideLineLineV(x, y, u, w, a, b, c, d) {
        const den = (x - u) * (b - d) - (y - w) * (a - c)
        if (den === 0) return { collide: false, x: 0, y: 0 }
        const t = ((x - a) * (b - d) - (y - b) * (a - c)) / den
        const s = -((x - u) * (y - b) - (y - w) * (x - a)) / den
        if (t >= 0 && t <= 1 && s >= 0 && s <= 1) {
            return { collide: true, x: x + t * (u - x), y: y + t * (w - y) }
        }
        return { collide: false, x: 0, y: 0 }
    }




    /**Determines if the given point is "to the right of" the given line. */
    static collideRightOfLine(ptx, pty, la, lb, lu, lw) {
        const vx = ptx - la
        const vy = pty - lb
        const nx = lb - lw
        const ny = -la + lu
        return vx * nx + vy * ny > 0
    }
    static collidePolygon(ptx, pty, polyXYXYXY) {
        let inside = false
        const len = polyXYXYXY.length
        for (let i = 0, j = len - 2; i < len; i += 2) {
            const xi = polyXYXYXY[i], yi = polyXYXYXY[i + 1]
            const xj = polyXYXYXY[j], yj = polyXYXYXY[j + 1]
            const intersects = ((yi > pty) !== (yj > pty)) &&
                (ptx < (xj - xi) * (pty - yi) / (yj - yi) + xi)
            if (intersects) inside = !inside
            j = i
        }
        return inside
    }

    /**@deprecated*/
    static collidePolygonConvexOnly(ptx, pty, polyXYXYXY) {
        const initial = MM.collideRightOfLine(
            ptx, pty, polyXYXYXY.at(-2), polyXYXYXY.at(-1), polyXYXYXY[0], polyXYXYXY[1]
        )
        for (let i = 0; i < polyXYXYXY.length - 4; i += 2) {
            if (initial !==
                MM.collideRightOfLine(ptx, pty, ...polyXYXYXY.slice(i, i + 4))
            ) { return false }
        }
        return true
    }
    //#region MM.drawPolygon
    /**@param {RenderingContext} screen  */
    static drawPolygon(screen, polyXYXYXY, { color = "black", outline = 3, outline_color = "blue", opacity = 0 } = {}) {
        if ((!color && !outline) || opacity == 1) { return }
        screen.globalAlpha = 1 - opacity
        screen.beginPath()
        screen.moveTo(polyXYXYXY.at(-2), polyXYXYXY.at(-1))
        for (let i = 0; i < polyXYXYXY.length; i += 2) {
            screen.lineTo(polyXYXYXY[i], polyXYXYXY[i + 1])
        }
        screen.closePath()
        if (color) {
            screen.fillStyle = color
            screen.fill()
        }
        if (outline) {
            screen.lineWidth = outline
            screen.strokeStyle = outline_color
            screen.stroke()
        }
        screen.globalAlpha = 1
    }
    //#endregion

    //#region drawQuadraticSpline
    /**@param {RenderingContext} ctx  */
    static drawQuadraticSpline(ctx, positions, {
        color = "blue", outline = 2, outline_color = "black"
    } = {}) {
        if (!color && !outline) return
        if (!positions || !positions.length) return
        ctx.beginPath()
        const n = positions.length
        for (let i = 0; i <= n; i++) {//quadratic
            const p = positions[i % n]
            const next = positions[(i + 1) % n]
            const mid = { x: (p.x + next.x) / 2, y: (p.y + next.y) / 2 }
            if (i == 0)
                ctx.moveTo(mid.x, mid.y)
            else
                ctx.quadraticCurveTo(p.x, p.y, mid.x, mid.y)
        }
        ctx.closePath()
        if (color) {
            ctx.fillStyle = color
            ctx.fill()
        }
        if (outline) {
            ctx.strokeStyle = outline_color
            ctx.lineWidth = outline
            ctx.stroke()
        }
    }
    //#endregion

    //#region drawCubicSpline
    /**@param {RenderingContext} ctx  */
    static drawCubicSpline(ctx, positions, {
        color = "blue", outline = 2, outline_color = "black"
    } = {}) {
        if (!color && !outline) return
        ctx.beginPath()
        const n = positions.length
        for (let i = 0; i < n - 1; i++) {
            const p0 = positions[(i - 1 + n) % n]
            const p1 = positions[i]
            const p2 = positions[(i + 1) % n]
            const p3 = positions[(i + 2) % n]

            const cp1 = {
                x: p1.x + (p2.x - p0.x) / 6,
                y: p1.y + (p2.y - p0.y) / 6
            }
            const cp2 = {
                x: p2.x - (p3.x - p1.x) / 6,
                y: p2.y - (p3.y - p1.y) / 6
            }

            if (i === 0) {
                ctx.moveTo(p1.x, p1.y)
            }
            ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, p2.x, p2.y)
        }
        // ctx.closePath()
        if (color) {
            ctx.fillStyle = color
            ctx.fill()
        }
        if (outline) {
            ctx.strokeStyle = outline_color
            ctx.lineWidth = outline
            ctx.stroke()
        }
    }
    //#endregion









    static polyStar(x = 0, y = 0, outerSize = 32, {
        legs = 5, innerSize, innerRatio = 0.35,
        startAngle = 0
    } = {}) {
        const angles = Array.from({ length: legs }, (_, i) => i * TWOPI / legs - NINETYDEG + startAngle)
        const halfAngles = angles.map(x => x + TWOPI / legs / 2)
        innerSize ??= innerRatio * outerSize
        const outer = angles.map(x => [Math.cos(x), Math.sin(x)]).map(x => x.map(x => x * outerSize))
        const inner = halfAngles.map(x => [Math.cos(x), Math.sin(x)]).map(x => x.map(x => x * innerSize))
        const vectors = outer.flatMap((x, i) => [x, inner[i]])
        const polyXYXYXY = vectors.flatMap(([u, w]) => [x + u, y + w])
        return polyXYXYXY
    }


    static arrayEquals(arr1, arr2) {
        return arr1.length == arr2.length && arr1.every((x, i) => x == arr2[i])
    }
    /**@deprecated */
    static arrToStr(arr) {
        return arr.join(",")
    }
    /**@deprecated */
    static strToArr(str) {
        return str.split(",").map(Number)
    }

    static collectToMap(arr, keyOrFunc) {
        const fn = typeof keyOrFunc === "function" ? keyOrFunc : x => x[keyOrFunc]
        const s = new Map()
        for (const item of arr) {
            if (!s.has(fn(item))) s.set(fn(item), [])
            s.get(fn(item)).push(item)
        }
        return s

    }


    static XYXYXYListToPairs(...XYXYXY) {
        if (XYXYXY.length % 2) {
            throw "Invalid input: XYXYXY must have an even number of terms"
        }
        return Array(XYXYXY.length / 2).fill().map((_, i) => [XYXYXY[2 * i], XYXYXY[2 * i + 1]])
    }

    static XYXYXYListToTwoArrays(...XYXYXY) {
        if (XYXYXY.length % 2) {
            throw "Invalid input: XYXYXY must have an even number of terms"
        }
        return [XYXYXY.filter((_, i) => !(i % 2)), XYXYXY.filter((_, i) => i % 2)]
    }
    /**@param {Rect} rect */
    static rectToRhombus(rect) {
        return [
            [rect.centerX, rect.top],
            [rect.right, rect.centerY],
            [rect.centerX, rect.bottom],
            [rect.left, rect.centerY]
        ].flatMap(([x, y]) => [x - rect.width / 4, y + rect.height / 4])

    }

    /**
     * @param {number} x @param {number} y the point
     * @param {number} a @param {number} b line one end
     * @param {number} c @param {number} d line other end
     */
    static closestPointOnSegment(x, y, a, b, c, d) {
        const dx = c - a
        const dy = d - b
        if (dx === 0 && dy === 0) return { x: a, y: b }
        let t = ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)
        t = Math.max(0, Math.min(1, t)) //clamp
        return {
            x: a + t * dx,
            y: b + t * dy,
            t: t //also the parameter!
        }
    }

    /**
     * Raycast to line segment
     * @param {number} x @param {number} y the point
     * @param {number} u @param {number} w vector of ray direction (need not be unit)
     * @param {number} a @param {number} b line one end
     * @param {number} c @param {number} d line other end
     * @returns {hit: Boolean, t:number, r:?number} 
     *  t = distance to hit as a multiple of length(u,w)
     *  r = position along segment (a,b)->(c,d) normalized to 0<=t<=1
     */
    static raycastToSegment(x, y, u, w, a, b, c, d) {
        const dx = c - a
        const dy = d - b
        const denom = u * dy - w * dx
        if (!denom) return { hit: false, t: Infinity, r: null } //parallel
        const t = ((a - x) * dy - (b - y) * dx) / denom
        const r = ((a - x) * w - (b - y) * u) / denom
        if (t >= 0 && r >= 0 && r <= 1) {
            return { hit: true, t, r }
        } return { hit: false, t: Infinity, r: null }
    }


    static brokenLineFunction(...polyXYXYXY) {
        const xs = polyXYXYXY.filter((_, i) => !(i % 2))
        const ys = polyXYXYXY.filter((_, i) => i % 2)
        const ret = function (u) {
            if (u < xs[0] || u > xs.at(-1)) { return undefined }
            let i = xs.findIndex(x => u <= x)
            i = i == 0 ? 1 : i
            return ys[i - 1] + (u - xs[i - 1]) / (xs[i] - xs[i - 1]) * [ys[i] - ys[i - 1]]
        }
        return ret
    }

    static pointTransformation(x, y, a, b, s, t) {
        return [x / b + s, y * a + t]
    }

    static functionTransformation(func, a, b, s, t) {
        return (x) => {
            return a * func(b * (x - s)) + t
        }
    }
    /**
     * @param {Array<number>} xs 
     * @param {Array<number>} ys 
     * @returns {Function}*/
    static lagrange(xs, ys) {
        return (x) => ys.reduce((s, yi, i) =>
            s + yi * xs.reduce((p, xj, j) => i !== j ? p * (x - xj) / (xs[i] - xj) : p, 1), 0)
    }

    static time() {
        return new Date().toTimeString().slice(0, 8)
    }

    static dateAndTime() {
        const d = new Date()
        const pad = n => n.toString().padStart(2, '0')
        return `${pad(d.getFullYear())}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}. ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    }
    static dateAndTimeShort() {
        return MM.lettersAndNumberOnly(MM.dateAndTime())
    }

    static timestampToTime(timestamp) {
        new Date(timestamp).toTimeString().slice(0, 8)
    }

    static toMMSS(miliseconds) {
        const seconds = miliseconds / 1000
        return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds) % 60).padStart(2, "0")}`
    }

    static localStorageBackup(key, howmany = 5) {
        for (let i = howmany; i > 0; i--) {
            localStorage.setItem(`${key}_${i}`, localStorage.getItem(`${key}_${i - 1}`))
        }
        if (key.slice(-2) !== "_0") {
            localStorage.setItem(key + "_0", localStorage.getItem(key))
        }
    }

    static isFullscreen() {
        return !!(document.fullscreenElement || document.webkitFullscreenElement ||
            document.mozFullScreenElement || document.msFullscreenElement)
    }

    static toggleFullscreen(whatToDo) {
        try {
            const isFull = this.isFullscreen()
            if ((whatToDo === true || whatToDo === undefined) && !isFull) {
                const elem = document.documentElement
                const request = elem.requestFullscreen || elem.webkitRequestFullscreen ||
                    elem.webkitRequestFullScreen || elem.mozRequestFullScreen ||
                    elem.msRequestFullscreen
                if (request) {
                    const options = { navigationUI: 'hide' }
                    request.call(elem, options).catch(err => {
                        console.error("can't enter fullscreen", err)
                    })
                }
                return true
            }
            if ((whatToDo === false || whatToDo === undefined) && isFull) {
                const exit = document.exitFullscreen || document.webkitExitFullscreen ||
                    document.webkitCancelFullScreen || document.mozCancelFullScreen ||
                    document.msExitFullscreen
                if (exit) {
                    exit.call(document).catch(err => console.error("can't exit fullscreen", err))
                }
                return false
            }
        } catch (err) {
            console.error("fullscreen error", err)
        }
    }

    static loadScript(scriptName, callback) {
        const oldGlobals = Object.keys(window)
        const script = document.createElement("script")
        script.onload = () => {
            console.log(scriptName, "succesfully loaded.\nNew globals:", Object.keys(window).filter(x => !oldGlobals.includes(x)))
            callback?.()
        }
        script.src = scriptName
        document.head.appendChild(script)
    }

    static loadScriptPromise(scriptName) {
        return new Promise((resolve, reject) => {
            const oldGlobals = Object.keys(window)
            const script = document.createElement("script")
            script.onload = () => {
                console.log(scriptName, "succesfully loaded.\nNew globals:", Object.keys(window).filter(x => !oldGlobals.includes(x)))
                script.remove()
                resolve()
            }
            script.onerror = (err) => {
                script.remove()
                reject(err)
            };
            script.src = scriptName
            document.head.appendChild(script)
        })
    }

    static getByPath(path, startObj) {
        startObj ??= window
        const keys = path.split('.');
        const lastKey = keys.pop();
        const target = keys.reduce((obj, key) => obj[key], startObj);
        return target[lastKey]
    }
    static setByPath(path, value, startObj) {
        startObj ??= window
        const keys = path.split('.');
        const lastKey = keys.pop();
        const target = keys.reduce((obj, key) => obj[key], startObj);
        target[lastKey] = value;
    }

    static valueToColor(v) {
        return v < 0
            ? `rgb(255,${Math.floor(255 * (1 + v))},${Math.floor(255 * (1 + v))})`
            : `rgb(${Math.floor(255 * (1 - v))},${Math.floor(255 * (1 - v))},255)`
    }

    static getHSLrainbow(numberOfColors, { saturation = 75, lighting = 50, alpha = 1, hueOffset = 0 } = {}) {
        return Array.from({ length: numberOfColors }, (_, i) => `hsl(${i / numberOfColors * 360 + hueOffset | 0} ${saturation}% ${lighting}%${alpha != 1 ? ` / ${alpha}` : ""})`)
    }

    /**@param {Array<Array<string>>} strArrArr  */
    static tableStr(strArrArr, labels, spacing = 2) {
        if (!strArrArr || strArrArr.length == 0 || strArrArr[0].length == 0) return ""
        const strings = strArrArr.map(row => row.map(String))
        const connector = Array(spacing).fill(" ").join("")
        const longestLengths = (labels ?? strings[0]).map(x => x.length)
        strings.forEach(row => row.forEach((x, i) => {
            if (x.length > longestLengths[i]) longestLengths[i] = x.length
        }))
        let res = strings.map(row =>
            row.map((x, i) => String(x).padEnd(longestLengths[i])).join(connector)
        ).join("\n")
        if (labels) {
            const divisorLine = Array(longestLengths.reduce((s, t) => s + t) + (longestLengths.length - 1) * spacing).fill("-").join("")
            res =
                labels.map((x, i) => String(x).padEnd(longestLengths[i])).join(connector)
                + "\n" + divisorLine
                + "\n" + res
        }
        return res
    }
    /**
     * @param {Array<Array<string>>} strArrArr
     * @param {?string[]} labels 
     * @param {Object} [options={}] 
     * @param {number} [options.border=1] 
     * @param {string[][]} [options.colors] 
     * @param {string[]} [options.labelColors] 
     * @returns {string}
     */
    static tableHTML(strArrArr, labels, { border = 1, colors, labelColors } = {}) {
        if (!strArrArr || !strArrArr.length || !strArrArr[0].length) return ""
        const wrap = (tag, str, params = "") => `<${tag} ${params}>${str}</${tag}>`
        let headers = ""
        if (labels) {
            const headerCells = labels.map((label, colIdx) => {
                const color = labelColors && labelColors[colIdx] ? labelColors[colIdx] : null
                const styleAttr = color ? `style="background-color: ${color};"` : ""
                const params = ["align=left", styleAttr].filter(Boolean).join(" ")
                return wrap("th", label, params)
            }).join("")
            headers = wrap("tr", headerCells)
        }
        let entries = strArrArr.map((row, rowIdx) => {
            const cells = row.map((cell, colIdx) => {
                const color = colors && colors[rowIdx] && colors[rowIdx][colIdx] ? colors[rowIdx][colIdx] : null
                const styleAttr = color ? `style="background-color: ${color};"` : ""
                const params = ["nowrap", styleAttr].filter(Boolean).join(" ")
                return wrap("td", cell, params)
            }).join("")
            return wrap("tr", cells)
        }).join("")

        return `<table${border ? " border=" + border : ""}>${headers}${entries}</table>`
    }
    static lettersAndNumberOnly(str) {
        return str ? str.replace(/\W/g, '') : ""
    }

    static lettersNumbersSpacesOnly(str) {
        return str ? str.replace(/[^a-zA-Z0-9 ]/g, '') : "";
    }

    static downloadFile(content, filename = `unnamed${Date.now()}.txt`, mimeType = 'text/plain') {
        const blob = new Blob([content], { type: mimeType })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        a.click()
        setTimeout(() => {
            URL.revokeObjectURL(url)
            a.remove()
        }, 3000)
    }

    /**
     * @example MMdownloadAsZip(['./map.png', './data.json', './sprites/player.png']);
     * @param {*} fileUrls 
     * @param {string} [zipName='files.zip'] 
     * @returns {Promise} 
     */
    static async downloadAsZip(fileUrls, zipName = 'files.zip') {
        if (!window.JSZip) {
            await Promise.any([
                MM.loadScriptPromise("./zs/jszip.min.js"),
                MM.loadScriptPromise("./../zs/jszip.min.js")
            ])
        }
        if (!window.JSZip) throw new Error("failed to load JSZip")
        const zip = new window.JSZip();
        await Promise.all(fileUrls.map(async (url) => {
            const response = await fetch(url)
            const blob = await response.blob()
            const filename = url.split('/').at(-1)
            zip.file(filename, blob)
        }))
        const content = await zip.generateAsync({ type: 'blob' })
        const a = document.createElement('a')
        a.href = URL.createObjectURL(content)
        a.download = zipName.endsWith(".zip") ? zipName : zipName + ".zip"
        a.click()
        URL.revokeObjectURL(a.href)
        a.remove()
    }


    static async downloadEmojis(emojis) {
        if (!window.JSZip) {
            await Promise.any([
                MM.loadScriptPromise("./zs/jszip.min.js"),
                MM.loadScriptPromise("./../zs/jszip.min.js"),
                MM.loadScriptPromise("./../../zs/jszip.min.js")
            ])
        }
        if (!window.JSZip) throw new Error("failed to load JSZip")
        const c = document.createElement('canvas'), ctx = c.getContext('2d')
        c.width = c.height = 64
        const zip = new window.JSZip()
        for (let [i, e] of emojis.entries()) {
            ctx.fillStyle = 'rgba(0,0,0,0)'
            ctx.fillRect(0, 0, 64, 64)
            ctx.font = '48px "Segoe UI Emoji", "Apple Color Emoji"'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillStyle = 'black'
            ctx.fillText(e, 32, 32)
            const blob = await new Promise(r => c.toBlob(r))
            zip.file(`emoji_${i}.png`, blob)
        }
        const blob = await zip.generateAsync({ type: 'blob' })
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'emojis.zip'
        a.click()
        URL.revokeObjectURL(a.href)
    }

    static fetchSyncText(url) {// Synchronous XMLHttpRequest (deprecated, freezes the page)
        const xhr = new XMLHttpRequest()
        xhr.open('GET', url, false)  // false = synchronous
        xhr.send()
        return xhr.responseText
    }


    static exportJSON(data, filename = "data.json", alsoAlert = false) {
        if (alsoAlert)
            alert(`Your browser will now download a file called ${filename}.\nYou can later use this file to transfer all your data to a different device or browser.`)
        try {
            const a = document.createElement("a")
            a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }))
            a.download = filename.endsWith(".json") ? filename : filename + ".json"
            a.click()
            a.remove()
        } catch (err) { console.error(err) }
    }

    static importAnyTextFile(onlyAccept = null) {
        return new Promise((resolve, reject) => {
            const input = document.createElement("input")
            input.type = "file"
            if (onlyAccept) input.accept = onlyAccept
            input.onchange = ev => {
                const file = ev.target.files[0]
                if (!file) reject(new Error("No file selected!"))
                const reader = new FileReader()
                reader.onload = (e) => {
                    try {
                        resolve(e.target.result)
                    } catch (error) { reject(error) }
                    input.remove()
                }
                reader.onerror = err => reject(err)
                reader.readAsText(file)
            }
            input.oncancel = () => reject(new Error("File selection cancelled")) //may not exist?
            input.click()
        })
    }

    static filePicker(onlyAccept = null) {
        return new Promise((resolve, reject) => {
            const input = document.createElement("input")
            input.type = "file"
            if (onlyAccept) input.accept = onlyAccept
            input.onchange = ev => {
                const file = ev.target.files[0]
                if (!file) reject(new Error("No file selected!"))
                resolve(ev.target.files[0])
            }
            input.oncancel = () => reject(new Error("File selection cancelled")) //may not exist?
            input.click()
        })
    }
    /**@returns {Promise<string>} */
    static importJSON(alsoAlert = false) {
        if (alsoAlert)
            alert(`Your browser will now ask you to open a file.\nSelect a file you exported earlier to load in that data.`)
        return new Promise((resolve, reject) => {
            const input = document.createElement('input')
            input.type = "file"
            input.accept = ".json,application/json"
            input.onchange = (ev) => {
                const file = ev.target.files[0]
                if (!file)
                    return reject(new Error("No file selected"))
                const reader = new FileReader()
                reader.onload = (e) => {
                    try {
                        resolve(JSON.parse(e.target.result))
                    } catch (error) {
                        reject(new Error("Invalid JSON file"))
                    }
                    input.remove()
                }
                reader.onerror = () => reject(new Error("Failed to read file"))
                reader.readAsText(file)
            }
            input.oncancel = () => reject(new Error("File selection cancelled"))
            input.click()
        })
    }

    static importExcel(xlsxjsLocation) {
        if (!window.XLSX) {
            MM.loadScript(xlsxjsLocation ?? "./zs/xlsx.full.min.js", MM.importExcel)
        }
        return new Promise((resolve, reject) => {
            try {
                const input = document.createElement('input')
                input.type = 'file'
                input.accept = '.xlsx,.xls'
                input.onchange = async (e) => {
                    try {
                        const data = await e.target.files[0].arrayBuffer()
                        const wb = XLSX.read(data)
                        const ws = wb.Sheets[wb.SheetNames[0]]
                        const json = XLSX.utils.sheet_to_json(ws, { header: 1 }) //is actually an array
                        resolve(json)
                    } catch (err) { reject(err) }
                    input.remove()
                }
                input.click()
            } catch (err) { reject(err) }
        })
    }
    /** @param {string[][]} array      */
    static exportExcel(array, filename = "exportedExcel") {
        if (!window.XLSX) {
            throw "XLSX not loaded!"
        }
        const ws = XLSX.utils.aoa_to_sheet(array)
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
        XLSX.writeFile(wb, filename.endsWith(".xlsx") ? filename : filename + ".xlsx")
    }

    static exportExcelMany(objSheets, filename = "exportedExcelMany") {
        if (!window.XLSX) throw new Error("XLSX not loaded")
        const wb = XLSX.utils.book_new()
        for (const [sheetName, data] of Object.entries(objSheets)) {
            const ws = XLSX.utils.aoa_to_sheet(data)
            XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31)) // Excel max sheet name length
        }
        XLSX.writeFile(wb, filename.endsWith(".xlsx") ? filename : filename + ".xlsx")
    }

    static exportJSONtoExcel(json, filename = "excelFromJSON") {
        const s = val => typeof val === 'function'
            ? val.toString()
            : JSON.stringify(val)
        const arr = Array.from(Object.entries(json).map(([key, val]) => [key, s(val)]))
        MM.exportExcel(arr, filename)
    }




    /**
     * Alternative to window.open() for tauri.
     * @param {string} str - What link to open.
     * */
    static newTabLink(str) {
        const a = document.createElement('a')
        a.href = str
        a.target = '_blank'
        a.click()
        a.remove()
    }

    static newTabTextFile(str) {
        const tab = window.open()
        tab.document.write(`<pre style="font-family:monospace">${str}</pre>`)
        tab.document.close()
    }

    static newTabHTML(html, title = "Game More!", preTagAlso = false) {
        const blob = new Blob([`
<!DOCTYPE html>
<html>
<head><title>${title}</title></head>
<body>
${preTagAlso ? "<pre>" : ""}${html}${preTagAlso ? "</pre>" : ""}
</body>
</html>
`], { type: 'text/html' });
        const url = URL.createObjectURL(blob)
        const tab = window.open(url, '_blank')
        // setTimeout(() => URL.revokeObjectURL(url), 100) //no need to revoke
    }



    /**
     * Creates an inline Web Worker from a function that returns a value.
     * @param {Function} fn - Function for the worker. SINGLE ARGUMENT
     * @returns {Worker} A Web Worker instance.
     * @example
     * const worker = MM.createWorker(x => x ** 2)
     * worker.onmessage = e => console.log(e.data)
     * worker.postMessage(12) //eventually logs 144
     */
    static createWorker(fn) {
        const blob = new Blob([`
            const fn = ${fn.toString()};
            self.onmessage = (e) => {
            self.postMessage(fn(e.data));
            };
    `], { type: 'application/javascript' });
        return new Worker(URL.createObjectURL(blob));
    }

    static objectSize(obj, multiplier = 1) {
        const str = JSON.stringify(obj)
        const bytes = new TextEncoder().encode(str).length * multiplier
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    }


    /**
   * Creates a deferred Promise with external resolve/reject controls.
   * @returns {{promise: Promise, resolve: Function, reject: Function}}
   * @example
   * const { promise, resolve } = MM.defer()
   * setTimeout(resolve, 1000)
   * await promise //Resolves after 1 second
   */
    static defer() {
        let resolve, reject;
        const promise = new Promise((res, rej) => {
            resolve = res;
            reject = rej;
        });
        return { promise, resolve, reject };
    }

    /**
     * No args support yet.
     * @param {Function} func - function without arguments
     * @param {number} time - in seconds
     * @returns {Function}
     */
    static timeCachedFunction(func, time = 60 * 1000, isLogging = false) {
        const origFunc = func
        let lastCalledAt = 0
        let lastCached = null
        return function (forcedRefresh = false) {
            if (forcedRefresh || (Date.now() - lastCalledAt > time)) {
                lastCalledAt = Date.now()
                lastCached = origFunc()
                isLogging && console.log(`Function called. Caching for ${(time / 1000).toFixed(0)} seconds`, origFunc.name)
            } else {
                isLogging && console.log(
                    `Results retrieved from cache. Next update in ${((time - (Date.now() - lastCalledAt)) / 1000).toFixed(0)} seconds.`
                    , origFunc.name)
            }
            return lastCached
        }
    }



    static memoryCachedFunction(func) {
        throw "not yet implemented"
    }

    /**
     * Safely stringifies an object, handling circular references, DOM elements, and unstringifiable values.
     * @param {Object} obj - The object to stringify
     * @param {Object} [options] - Configuration options
     * @param {Array<Function>} [options.include=[]] - Classes to include (if empty, includes all)
     * @param {Array<Function>} [options.exclude=[]] - Classes to exclude (takes priority over include)
     * @param {Boolean} [options.functions=[]]
     * @returns {string} JSON string with problematic values replaced by "@DOM", "@Circular", "@Excluded", or "@Error"
     * Thank you DeepSeek.
     * @deprecated
     */
    static safeStringify(obj, { include = [], exclude = [], functions = false } = {}) {
        const keep = v => !v || typeof v !== 'object' ? true : exclude.some(c => v instanceof c) ? false : include.length ? include.some(c => v instanceof c) : true;
        const clean = (v, path = new Set()) => {
            if (v?.nodeType) return "@DOM";
            if (!keep(v)) return "@Excluded";
            if (v && typeof v === 'object') {
                if (path.has(v)) {
                    if (v instanceof Map) return "@Map";
                    if (v instanceof Set) return "@Set";
                    if (typeof v === 'function') return functions ? v.toString() : "@FunctionCircular";
                    return "@Circular";
                }
                path.add(v);
                let result;
                if (Array.isArray(v)) result = v.map(x => x && typeof x === 'object' ? clean(x, path) : clean(x, path));
                else if (v instanceof Map) return "@Map";
                else if (v instanceof Set) return "@Set";
                else { result = {}; for (const k in v) { const x = v[k]; result[k] = x && typeof x === 'object' ? clean(x, path) : clean(x, path); } }
                path.delete(v);
                return result;
            }
            if (typeof v === 'function') return functions ? v.toString() : "@Function";
            if (typeof v === 'symbol') return "@Symbol";
            return v;
        };
        return JSON.stringify(clean(obj));
    }


    /**@param {Object} original - must be stringifiable  */
    static differenceManager(original) {
        return {
            _snapshot: { ...original },
            getDifference(current) {
                const diff = {}
                for (const [key, val] of Object.entries(current))
                    if (val !== this._snapshot[key]) diff[key] = val
                return diff
            },
            _snapshotJSONableOnly: JSON.parse(JSON.stringify(original)),
            getDifferenceJSONableOnly(current) {
                const diff = {}
                for (const [key, val] of Object.entries(current))
                    if (JSON.stringify(val) !== JSON.stringify(this._snapshotJSONableOnly[key])) diff[key] = val
                return diff
            }

        }
    }





    static promptUntilGood(promptStr, transformFn, conditionFn, on_repeat) {
        while (true) {
            let r = prompt(promptStr)
            transformFn && (r = transformFn(r))
            if (!conditionFn || conditionFn(r))
                return r
            on_repeat?.()
        }
    }


    /**@param {string} str  */
    static delimitedArrayFromString(str) {
        return ["\n", "\r", "\t", ",", ";"]
            .reduce((s, t) => s.flatMap(x => x.split(t)), [str])
            .map(x => x.trim())
            .filter(x => x !== "")
    }

    static delimitedNumberArrayFromString(str) {
        return MM.delimitedArrayFromString(str).map(x => +x).filter(x => Number.isFinite(x))
    }





    /**@param {string} str  */
    static capitalizeFirstLetter(str) {
        return str[0].toUpperCase() + str.slice(1)
    }

    /**
     * @param {string} txt
     * @param {string|string[]} delimiters
     * @returns {{piece:string,by:string}[]}
     */
    static delimitedText(txt, delimiters) {
        if (!txt) return []
        if (delimiters == null) throw new Error("no delimiter was given")
        if (!Array.isArray(delimiters)) delimiters = [...delimiters]
        const result = []
        let i = 0
        const stack = []
        while (i < txt.length) {
            let foundDelim = null
            let openIdx = -1
            for (const d of delimiters) {
                const idx = txt.indexOf(d, i)
                if (idx !== -1 && (openIdx === -1 || idx < openIdx)) {
                    openIdx = idx
                    foundDelim = d
                }
            }
            if (foundDelim === null) {
                if (i < txt.length) result.push({ piece: txt.substring(i), by: "" })
                break
            }
            if (openIdx > i) result.push({ piece: txt.substring(i, openIdx), by: "" })
            // Check if this is an opening delimiter (not closing a previous one)
            if (stack.length > 0 && foundDelim !== stack[stack.length - 1]) {
                throw new Error(`nesting not allowed: ${foundDelim} inside ${stack[stack.length - 1]}`)
            }
            const closeIdx = txt.indexOf(foundDelim, openIdx + 1)
            if (closeIdx === -1) throw new Error(`unclosed delimiter: ${foundDelim}`)
            // Check for any other delimiter opening before this one closes
            for (const d of delimiters) {
                const nextOpen = txt.indexOf(d, openIdx + 1)
                if (nextOpen !== -1 && nextOpen < closeIdx) {
                    throw new Error(`nesting not allowed: ${d} inside ${foundDelim}`)
                }
            }
            result.push({ piece: txt.substring(openIdx + 1, closeIdx), by: foundDelim })
            i = closeIdx + 1
        }
        if (stack.length > 0) throw new Error(`unclosed delimiter: ${stack[stack.length - 1]}`)
        return result
    }

    static delimitedReplace(txt, delimiter, left, right) {
        if (!txt) return ""
        const chopped = MM.delimitedText(txt, delimiter)
        let result = ""
        for (const x of chopped) {
            if (x.by === delimiter) {
                result += left + x.piece + right
            } else {
                result += x.piece
            }
        }
        return result
    }

    static delimitedReplaceExtract(txt, delimiter, left, right) {
        if (!txt) return { txt: "", extracted: [] }
        right ??= left
        const chopped = MM.delimitedText(txt, delimiter)
        let result = ""
        const extracted = []
        for (const x of chopped) {
            if (x.by === delimiter) {
                extracted.push(x.piece)
                result += left + x.piece + right
            } else {
                result += x.piece
            }
        }
        return { txt: result, extracted }
    }
    /**@param {number[][]} grid  */
    static cellularAutomata(grid, { minimumNeighboursNeeded = 5 } = 5) {
        const neighbours = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
        const numberOfNeighbors = (i, j) => neighbours.reduce((s, [u, w]) => (s + grid[i + u]?.[j + w] ?? 0), 0)
        return grid.map((x, i) => x.map((_, j) => numberOfNeighbors(i, j) >= minimumNeighboursNeeded))
    }

    /**@param {number[][]} grid  */
    static conwaysGameOfLife(grid) {
        const neighbours = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
        const numberOfNeighbors = (i, j) => neighbours.reduce((s, [u, w]) => s + (grid[i + u]?.[j + w] ?? 0), 0)
        return grid.map((x, i) => x.map((alive, j) => {
            const n = numberOfNeighbors(i, j)
            if (n == 3) return true
            if (n == 2 && alive) return true
            return false
        }))
    }


    /**
     * returns a BFS-generated flow field from every connected cells of the grid to the target
     * target cell is grid[targetY][targetX]
     * @static
     * @param {boolean[][]} grid - truthy values are walkable
     * @param {number} targetX 
     * @param {number} targetY 
     * @param {?number} earlyReturnX - cancels the search when this cell is reached
     * @param {?number} earlyReturnY - cancels the search when this cell is reached
     * @returns {[number,number,number][][]} - [dx,dy,distance] for each cell that can reach, true for unreachable, and false for walls
     */
    static flowfieldBFS(grid, targetX, targetY, earlyReturnX, earlyReturnY) {
        const rows = grid.length
        const cols = grid[0].length
        const out = grid.map(x => x.map(Boolean))
        const hasEarlyReturn = earlyReturnX !== undefined && earlyReturnY !== undefined

        const queue = [[targetX, targetY, 0]]
        out[targetY][targetX] = [0, 0, 0]
        const DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]] //NESW
        while (queue.length) {
            const [x, y, dist] = queue.shift()

            for (const [dx, dy] of DIRECTIONS) {
                const nx = x + dx
                const ny = y + dy
                if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue
                if (out[ny][nx] !== true) continue
                out[ny][nx] = [-dx, -dy, dist + 1]
                if (hasEarlyReturn && ny === earlyReturnY && nx === earlyReturnX) return out
                queue.push([nx, ny, dist + 1])
            }
        }
        return out
    }

    /**
    * returns the shortest path from (sourceX, sourceY) to (targetX, targetY).
    * target cell is grid[targetY][targetX]
    * @static
    * @param {boolean[][]} grid - truthy values are walkable
    * @param {number} targetX
    * @param {number} targetY
    * @param {number} sourceX
    * @param {number} sourceY
    * @returns {[number,number][]|null} - path from source to target inclusive, or null if unreachable
    */
    static bestpathBFS(grid, targetX, targetY, sourceX, sourceY) {
        const rows = grid.length
        const cols = grid[0].length
        const visited = grid.map(x => x.map(Boolean))
        if (visited[targetY][targetX] !== true || visited[sourceY][sourceX] !== true) return null
        const parent = Array.from({ length: rows }, () => Array(cols).fill(null))
        const queue = [[targetX, targetY]]
        visited[targetY][targetX] = false
        const DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]] //NESW
        let found = false //awkward flag
        while (queue.length && !found) {
            const [x, y] = queue.shift()
            if (x === sourceX && y === sourceY) { found = true; break }
            for (const [dx, dy] of DIRECTIONS) {
                const nx = x + dx
                const ny = y + dy
                if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue
                if (visited[ny][nx] !== true) continue
                visited[ny][nx] = false
                parent[ny][nx] = [x, y]
                queue.push([nx, ny])
            }
        }
        if (!found) return null
        const path = []
        let x = sourceX, y = sourceY
        while (x !== targetX || y !== targetY) {
            path.push([x, y]);
            [x, y] = parent[y][x]
        }
        path.push([targetX, targetY])
        return path
    }


    /**
     * BSP
     * @static
     * @param {{ cols?: number; rows?: number; iterations?: number; minsize?: number; moregap?: number; }} [param0={}] 
     * @param {number} [param0.cols=190] 
     * @param {number} [param0.rows=100] 
     * @param {number} [param0.iterations=15] 
     * @param {number} [param0.minsize=3] 
     * @param {number} [param0.moregap=1] 
     * @returns {{ 
     * partitions: {x,y,w,h}[]; 
     * gridWithStr: string[][]; 
     * str: string; 
     * artisinal: string; 
     * roomsRects: {x,y,w,h}[]; 
     * gridWithFloorsTrue: boolean[][]; 
     * gridWithWallsTrue: boolean[][]; 
     * corridorsList: [number,number][][]; }} 
     */
    static bsp({ cols = 190, rows = 100, iterations = 15, minsize = 3, moregap = 1 } = {}) {
        const rect = function (x, y, w, h) { return ({ x, y, w, h }) }
        const split = r => {
            if (r.w < 2 * (minsize + 2 * moregap) || r.h < 2 * (minsize + 2 * moregap)) return [r]
            if (r.w > r.h) {
                let bp = (minsize + 2 * moregap) + Math.floor(Math.random() * (r.w - 2 * (minsize + 2 * moregap)))
                return [rect(r.x, r.y, bp, r.h), rect(r.x + bp, r.y, r.w - bp, r.h)]
            } else {
                let bp = (minsize + 2 * moregap) + Math.floor(Math.random() * (r.h - 2 * (minsize + 2 * moregap)))
                return [rect(r.x, r.y, r.w, bp), rect(r.x, r.y + bp, r.w, r.h - bp)]
            }
        }
        const gridWithStr = Array(rows).fill().map(_ => Array(cols).fill("W"))
        let partitions = [rect(0, 0, cols, rows)]
        const carveRectangle = (r) => {
            for (let i = r.x; i < r.x + r.w; i++) {
                for (let j = r.y; j < r.y + r.h; j++) {
                    gridWithStr[j][i] = "F"
                }
            }
        }
        const pickRoom = (r) => {
            const w = minsize + Math.floor(Math.random() * (r.w - minsize - moregap))
            const h = minsize + Math.floor(Math.random() * (r.h - minsize - moregap))
            const x = r.x + moregap + Math.floor(Math.random() * (r.w - w - 2 * moregap))
            const y = r.y + moregap + Math.floor(Math.random() * (r.h - h - 2 * moregap))
            r.room = rect(x, y, w, h)
        }
        const center = r => [r.x + r.w / 2, r.y + r.h / 2].map(Math.floor)
        const corridorsList = []
        const carveCorridor = (r1, r2) => {
            const [c1, c2] = [r1, r2].map(center)
            const [xlower, xhigher] = c1[0] < c2[0] ? [c1[0], c2[0]] : [c2[0], c1[0]]
            const [ylower, yhigher] = c1[1] < c2[1] ? [c1[1], c2[1]] : [c2[1], c1[1]]
            const cells = []
            const [cornerX, cornerY] =
                // Math.random() < .5 
                true ? [c1[0], c2[1]] : [c2[0], c1[1]];
            for (let i = xlower; i <= xhigher; i++) {
                if (gridWithStr[cornerY][i] != "W") continue
                gridWithStr[cornerY][i] = "C"
                cells.push([cornerY, i])
            }
            for (let j = ylower; j <= yhigher; j++) {
                if (gridWithStr[j][cornerX] != "W") continue
                gridWithStr[j][cornerX] = "C"
                cells.push([j, cornerX])
            }
            if (cells.length) corridorsList.push(cells)
        }

        let lastNumberOfRooms = partitions.length
        while (iterations-- > 0) {
            partitions = partitions.flatMap(split)
            if (partitions.length == lastNumberOfRooms) {
                break
            }
            lastNumberOfRooms = partitions.length
        }
        partitions.forEach(pickRoom)
        const roomsRects = partitions.map(x => x.room)
        roomsRects.forEach(carveRectangle)
        //rooms that came from the same split are adjacent, so I can just do a shifting window
        roomsRects.slice(1).forEach((x, i) => carveCorridor(x, roomsRects[i]))

        const gridWithWallsTrue = gridWithStr.map(x => x.map(k => k == "W"))
        const gridWithFloorsTrue = gridWithWallsTrue.map(x => x.map(k => !k))
        const str = gridWithStr.map(x => x.join("")).join("\n")
        return {
            partitions,
            gridWithStr,
            str,
            artisinal: gridWithWallsTrue.map(x => x.map(k => k ? "#" : ".").join("")).join("\n"),
            roomsRects,
            gridWithFloorsTrue,
            gridWithWallsTrue,
            corridorsList,
        }
    }





    //#region vibe
    static graphRandomPartition(graph, d) {
        const n = graph.length;
        const partitions = [];
        const used = new Array(n).fill(false);
        const vertices = [...Array(n).keys()];

        const getComponent = (start, maxSize) => {
            const component = [];
            const queue = [start];
            const visited = new Set([start]);
            while (queue.length && component.length < maxSize) {
                const v = queue.shift();
                component.push(v);
                const neighbors = [...graph[v]];
                for (let i = neighbors.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [neighbors[i], neighbors[j]] = [neighbors[j], neighbors[i]];
                }
                for (const nb of neighbors) {
                    if (!used[nb] && !visited.has(nb) && component.length < maxSize) {
                        visited.add(nb);
                        queue.push(nb);
                    }
                }
            }
            return component;
        };

        const grow = (component, targetSize) => {
            const set = new Set(component);
            while (component.length < targetSize) {
                const boundary = [];
                for (const v of component) {
                    for (const nb of graph[v]) {
                        if (!used[nb] && !set.has(nb)) boundary.push(nb);
                    }
                }
                if (!boundary.length) break;
                const newV = boundary[Math.floor(Math.random() * boundary.length)];
                component.push(newV);
                set.add(newV);
            }
            return component;
        };

        for (let attempt = 0; attempt < 500; attempt++) {
            used.fill(false);
            partitions.length = 0;
            for (let i = vertices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [vertices[i], vertices[j]] = [vertices[j], vertices[i]];
            }
            let success = true;
            for (const start of vertices) {
                if (!used[start]) {
                    let comp = getComponent(start, d);
                    if (comp.length < d) comp = grow(comp, d);
                    if (comp.length !== d) { success = false; break; }
                    comp.forEach(v => used[v] = true);
                    partitions.push(comp);
                }
            }
            if (success && partitions.length === n / d) return partitions;
            if (partitions.length === n / d - 1 && !success) {
                const remaining = [];
                for (let i = 0; i < n; i++) if (!used[i]) remaining.push(i);
                if (remaining.length === d) {
                    const visited = new Set();
                    const stack = [remaining[0]];
                    visited.add(remaining[0]);
                    while (stack.length) {
                        const v = stack.pop();
                        for (const nb of graph[v]) {
                            if (remaining.includes(nb) && !visited.has(nb)) {
                                visited.add(nb);
                                stack.push(nb);
                            }
                        }
                    }
                    if (visited.size === d) {
                        partitions.push(remaining);
                        return partitions;
                    }
                }
            }
        }

        used.fill(false);
        partitions.length = 0;
        for (let i = 0; i < n; i++) {
            if (!used[i]) {
                const comp = [];
                const queue = [i];
                const visited = new Set([i]);
                while (queue.length && comp.length < d) {
                    const v = queue.shift();
                    comp.push(v);
                    for (const nb of graph[v]) {
                        if (!used[nb] && !visited.has(nb) && comp.length < d) {
                            visited.add(nb);
                            queue.push(nb);
                        }
                    }
                }
                comp.forEach(v => used[v] = true);
                partitions.push(comp);
            }
        }
        return partitions;
    }
    //#endregion

}
//#endregion


//#region GameEffects
class GameEffects {
    //requires a global "game" to run
    static fireworks(pos, howmany = 200, howlong = 2000, howbig = 5, howfar = 200) {
        const container = []
        const { x, y } = pos
        for (let i = 0; i < howmany; i++) {
            const theta = MM.random(-60, 180 + 60) * ONEDEG
            const vX = Math.cos(theta) * MM.random(.2, 3) * howfar
            const vY = -Math.sin(theta) * MM.random(.2, 3) * howfar
            const p = {
                x: x, y: y,
                color: MM.choice("red green blue orange".split(" ")),
                size: howbig,
                opacity: 0,
                draw: function (screen) {
                    MM.drawCircle(screen, this.x, this.y, this.size, {
                        color: this.color, opacity: this.opacity
                    })
                },
                animate: function (t) {
                    p.x = x + vX * t ** .5
                    p.y = y + vY * t ** .5 + t ** 2 * 200
                    p.opacity = t ** 2
                    p.size = howbig * (1 - t)
                }
            }
            container.push(p)
            /*game.animator.add_anim(Anim.custom(p, howlong, function (t) {
                p.x = x + vX * t ** .5 //* ((1 - t) / 2 + .5)
                p.y = y + vY * t ** .5 + t ** 2 * 200 //* ((1 - t) / 2 + .5)
                p.opacity = t ** 2
                p.size = howbig * (1 - t)
            }, null
                , {
                    on_end: () => {
                        //game.layers[9] = game.layers[9].filter(x => x !== p)

                    },
                }
            ))*/
        }
        const drawAll = (screen) => container.forEach(p => p.draw(screen))
        game.extras_on_draw.push(drawAll)
        game.animator.add_anim(Anim.custom(container, howlong, function (t) {
            container.forEach(p => p.animate(t))
        }, null, {
            on_end: () => game.extras_on_draw.splice(game.extras_on_draw.indexOf(drawAll), 1)
        }))


    }

    static fireworksShow(howmanytimes = 5) {
        const randomFireworks = () => {
            GameEffects.fireworks({ x: MM.random(100, game.WIDTH - 100), y: MM.random(100, game.HEIGHT - 100) })
        }
        const a = () => {
            return new Anim({}, MM.random(400, 1200), "delay", {
                on_end: randomFireworks
            })
        }
        randomFireworks()
        randomFireworks()
        game.animator.add_sequence(
            ...Array(howmanytimes).fill().map(_ => a())
        )
    }
    /**@returns {Array<Anim>} the sequence that WILL be played*/
    static victorySpin(lab, { scaleFactor = 1.6, repeat = 5 } = {}) {
        const origSize = lab.fontSize
        const newSize = origSize * scaleFactor
        const a = () => new Anim(lab, 300, "step", { varName: "fontSize", startVal: origSize, endVal: newSize })
        const b = () => new Anim(lab, 600, "stepMany", {
            varNames: ["rad", "fontSize"],
            endVals: [TWOPI, newSize],
            startVals: [0, newSize]
        })
        const c = () => new Anim(lab, 300, "step", { varName: "fontSize", startVal: newSize, endVal: origSize })
        const seq = []
        MM.forr(repeat, () => seq.push(a(), b(), c()))
        game.animator.add_sequence(seq)
        return seq

    }

    static dottedLine(fromX, fromY, toX, toY, {
        dotNumber = 5, spacing = null, size = 5, includeStart = true, includeEnd = true, color = "black",
        animate = true } = {}) {
        const Circ = function (x, y, size, color) {
            Object.assign(this, { x, y, size, color })
            this.draw = function (screen) {
                MM.drawCircle(screen, this.x, this.y, this.size, this)
            }
        }
        if (spacing) {
            dotNumber = Math.floor(MM.dist(fromX, fromY, toX, toY) / spacing)
        }
        const dotNumberActual = dotNumber + 2
        const dx = (toX - fromX) / (dotNumberActual - 1)
        const dy = (toY - fromY) / (dotNumberActual - 1)
        const positions = Array(dotNumberActual).
            fill([fromX, fromY].slice()).
            map((v, i) => [v[0] + i * dx, v[1] + i * dy])
        const objs = []
        for (const place of positions) {
            const c = new Circ(place[0], place[1], size, color)
            objs.push(c)
        }
        return objs
    }

    static sendFancy(b, tgt, time = 500, newParamsForCopy = {}) {
        /** @type {Button} cp */
        const cp = b.copy
        Object.assign(cp, newParamsForCopy)
        cp.interactable = false
        game.add_drawable(cp, 9)

        const startX = cp.centerX
        const startY = cp.centerY
        const targetX = tgt.centerX
        const targetY = tgt.centerY
        const origW = cp.width
        const origH = cp.height
        const origFontSize = cp.fontSize
        game.animator.add_anim(Anim.custom(cp, 500, function (t) {
            const scale = Anim.interpol(1, .5, t)
            cp.fontSize = origFontSize * scale
            cp.centerat(Anim.interpol(startX, targetX, t), Anim.interpol(startY, targetY, t))
            cp.resize(origW * scale, origH * scale)
        }, null, { on_end: () => { game.remove_drawable(cp) } }))
    }
    /**
     * @param {string} txt - Message to display
     * @param {{
     *   posFrac?: [number, number],
     *   sizeFrac?: [number, number],
     *   direction?: string,
     *   travelTime?: number,
     *   floatTime?: number,
     *   moreButtonSettings?: Button,
     *   close_on_release?: boolean,
     *   on_end?: Function
     * }} [options] - Configuration options
     * @param {string|Object} [preset] - Preset configuration
     * @returns {Button & {close:Function}}
     */
    static popup(txt, { posFrac = [.5, .8], sizeFrac = [.4, .1], direction = "bottom",
        travelTime = 500, floatTime = 1000,
        moreButtonSettings = { color: "yellow" },
        close_on_release = false,
        on_end = null } = {},
        preset
    ) {
        if (preset) {
            preset = typeof preset === "string" ? GameEffects.popupPRESETS[preset] : preset;
            ({
                posFrac = posFrac,
                sizeFrac = sizeFrac,
                direction = direction,
                travelTime = travelTime,
                floatTime = floatTime,
            } = preset)
            moreButtonSettings = { ...moreButtonSettings, ...preset.moreButtonSettings }
        }
        const b = new Button()
        const { width: W, height: H } = game.rect
        b.txt = txt
        b.fontSize = 30
        b.width = sizeFrac[0] * W
        b.height = sizeFrac[1] * H
        b.centerat(posFrac[0] * W, posFrac[1] * H)
        b.isBlocking = true
        b.tag = "popup"
        Object.assign(b, moreButtonSettings)
        const movement = {
            bottom: [0, (1 - posFrac[1] + sizeFrac[1]) * H],
            top: [0, -(posFrac[1] + sizeFrac[1]) * H],
            left: [-(posFrac[0] + sizeFrac[0]) * W, 0],
            right: [(1 - posFrac[0] + sizeFrac[0]) * W, 0]
        }[direction]
        const floatIn = new Anim(b, travelTime, Anim.f.moveFromRel, {
            dx: movement[0], dy: movement[1]
        })
        let notYetClosed = true
        const floatOut = new Anim(b, travelTime, Anim.f.moveToRel, {
            dx: movement[0], dy: movement[1],
            ditch: true,
            on_end: () => {
                notYetClosed && game.remove_drawable(b)
                notYetClosed && on_end?.()
                notYetClosed = false
            }
        })
        b.close = () => game.animator.add_anim(floatOut)
        if (close_on_release) b.on_release = b.close
        game.add_drawable(b, 8) // ----------------------------- layer 8 for popups
        if (floatTime == Infinity) { game.animator.add_anim(floatIn) }
        else { game.animator.add_sequence(floatIn, Anim.delay(floatTime), floatOut) }




        return b
    }

    static popupPRESETS = {
        bigYellow: { posFrac: [.5, .8], sizeFrac: [.4, .1], direction: "bottom", moreButtonSettings: { color: "yellow", fontSize: 40 } },
        bigRed: { posFrac: [.5, .8], sizeFrac: [.4, .1], direction: "bottom", moreButtonSettings: { color: "red", fontSize: 40 } },
        bigBlue: { posFrac: [.5, .8], sizeFrac: [.4, .1], direction: "bottom", moreButtonSettings: { color: "lightblue", fontSize: 40 } },
        smallPink: { sizeFrac: [.2, .05], posFrac: [.5, .9], moreButtonSettings: { color: "pink", fontSize: 24 } },
        megaBlue: { posFrac: [.5, .5], sizeFrac: [.9, .9], moreButtonSettings: { color: "lightblue", fontSize: 40 } },
        topleftGreen: { sizeFrac: [.2, .1], posFrac: [.125, .075], direction: "top", moreButtonSettings: { color: "lightgreen", fontSize: 32 } },
        topleftBlue: { sizeFrac: [.2, .1], posFrac: [.125, .075], direction: "top", moreButtonSettings: { color: "lightblue", fontSize: 32 } },
        topleftPink: { sizeFrac: [.2, .1], posFrac: [.125, .075], direction: "top", moreButtonSettings: { color: "lightpink", fontSize: 32 } },
        kfBlue: { sizeFrac: [.15, .05], posFrac: [.9, 0.05], direction: "right", moreButtonSettings: { font_color: "blue", fontSize: 24, color: "lightgray" } },
        kfRed: { sizeFrac: [.15, .05], posFrac: [.9, 0.05], direction: "right", moreButtonSettings: { font_color: "red", fontSize: 24, color: "lightgray" } },
        leftGreen: { sizeFrac: [.2, .1], posFrac: [.125, .1], direction: "left", moreButtonSettings: { color: "lightgreen", fontSize: 32 } },
        leftBlue: { sizeFrac: [.2, .1], posFrac: [.125, .1], direction: "left", moreButtonSettings: { color: "lightblue", fontSize: 32 } },
        leftPink: { sizeFrac: [.2, .1], posFrac: [.125, .1], direction: "left", moreButtonSettings: { color: "lightpink", fontSize: 32 } },
        leftLargePink: { sizeFrac: [.3, .15], posFrac: [.157, .1], direction: "left", moreButtonSettings: { color: "lightpink", fontSize: 32 } },
        redLinger: { moreButtonSettings: { color: "red" }, floatTime: 5000 },
        sideError: { floatTime: 2000, sizeFrac: [.3, .2], posFrac: [.83, .88], direction: "bottom", moreButtonSettings: { color: "red", fontSize: 32 } },
        rightError: { floatTime: 2000, sizeFrac: [.3, .2], posFrac: [.83, .12], direction: "right", moreButtonSettings: { color: "red", fontSize: 32 } },
        rightErrorSmall: { floatTime: 2000, sizeFrac: [.2, .05], posFrac: [.875, .0375], direction: "right", moreButtonSettings: { color: "red", fontSize: 32 } }


    }

    static popupPicture(dataurl, floatTime = 5000, doNotAllowCloseByRelease = false) {
        const q = new Image()
        q.src = dataurl
        q.onload = () => {
            const p = GameEffects.popup("",
                {
                    posFrac: [0.5, 0.51], sizeFrac: [0.98, 0.98], travelTime: 1000, floatTime: floatTime,
                    moreButtonSettings: { img: q, outline: 8 }
                })
            p.on_release = () => !doNotAllowCloseByRelease && p.close()
        }

    }


    static countdown(message = "Countdown", seconds, on_end = null) {
        const b = GameEffects.popup(null, {
            posFrac: [.5, .9], sizeFrac: [.5, .1], direction: "bottom", travelTime: 500, floatTime: (seconds - .25) * 1000,
            moreButtonSettings: {
                color: "orange",
                fontSize: 40,
                isBlocking: false
            },
            on_end: on_end
        })
        const a = Anim.custom({}, seconds * 1000, (t) => b.txt = `${message} ${Math.ceil(a.time / 1000)}`)
        game.animator.add_anim(a)

        //setTimeout(() => game.remove_drawable(b), (seconds + .5) * 1000)
        //on_end && setTimeout(on_end, seconds * 1000)
    }

    /**
     * @typedef {Object} DropDownMenuResult
     * @property {Button[]} menuButtons
     * @property {Function} close
     * @property {Function} autoClose - orders to close automatically on next release, whether hit or not
     * @property {Function(Inspector),string[]} addInspector
     * @property {?Inspector} inspector
     */
    /**
     * Adds to game automatically.
     * @param {Object<string,function> | Array<Array<string,function>>} objTextAndOnRelease
     * @param {Rect|null} backgroundRect 
     * @param {number|null} gridRows 
     * @param {number|null} gridColumns 
     * @param {Button|null} moreButtonSettings 
     * @param {Button|Array<Button>} alsoClosingButtons
     * @param {Boolean} addCloseButton 
     * @param {function} on_close
     * @returns {DropDownMenuResult}
     */
    static dropDownMenu(objTextAndOnRelease, backgroundRect = null, gridRows = null, gridColumns = 1,
        moreButtonSettings = {}, alsoClosingButtons = null, addCloseButton = true, on_close = null
    ) {
        if (Array.isArray(objTextAndOnRelease)) objTextAndOnRelease = Object.fromEntries(objTextAndOnRelease)
        const textList = Object.keys(objTextAndOnRelease)
        const on_clickList = Object.values(objTextAndOnRelease)
        const origOnReleases = [];
        const result = {}
        alsoClosingButtons && (alsoClosingButtons = Array.isArray(alsoClosingButtons) ? alsoClosingButtons : [alsoClosingButtons])
        result.close = () => {
            game.remove_drawables_batch(menu)
            alsoClosingButtons && alsoClosingButtons.forEach((b, i) => b.on_release = origOnReleases[i])
            result.inspector && (menu.forEach(x => result.inspector.removeChild(x)))
            on_close?.()
        }
        //add logic here: if menu already exists then delete it
        const menu = textList.map((x, i) => new Button({
            color: "pink",
            hover_color: "fuchsia",
            fontSize: 32,
            ...moreButtonSettings,
            txt: x,
            tag: "dropDown",
            on_release: () => {
                result.close() //unsure. closing first seems sensible
                on_clickList?.[i]?.()
            },
            isBlocking: true,
        }))
        if (addCloseButton) {
            const closeButton = menu[0].copy
            closeButton.txt = "Close"
            closeButton.on_release = () => result.close()
            menu.push(closeButton)
        }
        alsoClosingButtons && alsoClosingButtons.forEach(b => {
            origOnReleases.push(b.on_release)
            b.on_release = result.close

        }
        )
        if (gridRows && gridColumns) { //extend rows if must
            if (gridRows * gridColumns < menu.length) gridRows = 0 //by defaulting to no gridRows
        } else if (!gridRows && !gridColumns) {  //default to vertical stack if neither were given
            gridRows = menu.length
            gridColumns = 1
        } else if (gridColumns) {
            gridRows = Math.ceil(menu.length / gridColumns)
        } else { //here we must have gridRows
            gridColumns = Math.ceil(menu.length / gridRows)
        }
        const where = [game.mouser.x + 5, game.mouser.y + 5]
        backgroundRect ??= new Rect(0, 0, 0, 0)
        backgroundRect.width ||= gridColumns * menu[0].width
        backgroundRect.height ||= gridRows * menu[0].height
        backgroundRect.topleftat(...where)
        backgroundRect.fitWithinAnother(game.rect)
        Rect.packArray(menu, backgroundRect.splitGrid(gridRows, gridColumns).flat(), true)

        game.add_drawable(menu, 8)
        result.menuButtons = menu

        result.autoClose = () => game.mouser.on_release_once = () => game.once(result.close)
        /**@param {Inspector} inspector */
        result.addInspector = (inspector, texts) => {
            texts.slice(0, menu.length).forEach((x, i) =>
                inspector.addChild(menu[i], x))
            result.inspector = inspector
        }
        return result
    }

    /**
     * @param {Array<[string,Function]>} objTextAndOnRelease 
     * @param {Object} [param0={}] 
     * @param {Rect} [param0.backgroundRect=null] 
     * @param {number|null} [param0.gridRows=null] 
     * @param {number} [param0.gridColumns=1] 
     * @param {Button|null} [param0.moreButtonSettings={}] 
     * @param {Button[]} [param0.alsoClosingButtons=null] 
     * @param {Button|Button[]|null} [param0.addCloseButton=true] 
     * @param {?Function} [param0.on_close=null] 
     * @param {boolean} [param0.autoClose=true] 
     * @param {boolean} [param0.blockNextRelease=false]
     * @returns 
     */
    static dropDownBetter(objTextAndOnRelease, { backgroundRect = null, gridRows = null, gridColumns = 1,
        moreButtonSettings = { width: 200 }, alsoClosingButtons = null, addCloseButton = true, on_close = null,
        autoClose = true,
        // blockNextRelease = false
    } = {}) {
        // if (blockNextRelease) game.mouser.blockNextRelease()
        const ddm = GameEffects.dropDownMenu(objTextAndOnRelease, backgroundRect, gridRows, gridColumns, moreButtonSettings, alsoClosingButtons, addCloseButton, on_close)
        autoClose && (ddm.autoClose())
        return ddm
    }


    static dropDownDebugFunctionsFromAnObject(object, allowParameters = true) {
        return () => GameEffects.dropDownMenu(
            [...Object.entries(object)
                .filter(x => typeof x[1] === 'function')
                .filter(x => allowParameters || x[1].length == 0)
                .map(x => x[1].length == 0 ? x : [x[0], x[1].apply(x[1], Array(x[1].length).fill().map(prompt))])
            ], null, null, null, { width: 400 })
    }




    /**@deprecated */
    static fullMenuWithReplaceDEPR() {
        const oldLayers = game.layers
        game.layers = []
        const close = () => {
            game.layers = oldLayers
        }
        return { close, oldLayers }
    }

    static fullMenu(on_close) {
        const underlay = new Button({
            x: 0, y: 0, width: game.WIDTH, height: game.HEIGHT,
            isBlocking: true,
            outline: 0,
            opacity: 0.7,
            color: "black",
            fontSize: 108
        })
        const items = [underlay]
        const add = (drawable) => {
            items.push(drawable)
        }
        const panel = new Panel()
        panel.components = items
        game.add_drawable(panel)
        let closedAlready = false
        const close = () => {
            if (closedAlready) return
            closedAlready = true
            game.remove_drawable(panel)
            on_close?.()
        }
        panel.tag = "fullMenu"
        return {
            panel, menu: panel,
            activate: panel.activate, deactivate: panel.deactivate,
            add, underlay, items,
            close, tag: "fullMenu"
        }

    }



    /**@deprecated */
    static fullscreenTrickButton() {
        const invis = Button.fromRect(game.rect.copy)
        invis.visible = false
        invis.on_click = () => {
            try { document.documentElement.requestFullscreen().catch(() => console.error("can't fullscreen")) }
            catch (err) { console.error("can't fullscreen") }
            game.remove_drawable(invis)
        }
        game.add_drawable(invis)

    }


    /**
     * @param {number} [x=100] 
     * @param {number} [y=100] 
     * @param {number} width 
     * @param {number} height 
     * @param {Function(string)} on_pressingEnter 
     * @param {Function(string)} on_input 
     * @param {Object} [param0] 
     * @param {number} [param0.borderless=2] 
     * @param {string} [param0.color="white"] 
     * @returns {HTMLInputElement & {close:Function}} 
     */
    static inputBox(x = 100, y = 100, width, height, on_pressingEnter, on_input,
        { outline = 2, color = "white", } = {}
    ) {
        const hijacker = game.keyboarder.getHijacker()
        if (on_pressingEnter) hijacker.start()
        /** @type {HTMLInputElement & {close:Function}}*/
        const input = document.createElement((!on_pressingEnter) ? 'textarea' : 'input')
        input.style.position = 'absolute'
        input.id = "inputBox" //my own thing
        input.style.left = x + "px"
        input.style.top = y + "px"
        input.style.margin = "0"
        input.style.padding = "2 px"
        input.style.boxSizing = "border-box"
        input.style.border = outline ? "" : "${outline}px solid gray"
        input.style.outline = "none"
        // input.onfocus = () => input.style.border = outline ? "" : "${outline}px solid gray"
        input.style.backgroundColor = color
        width && (input.style.width = width + "px")
        height && (input.style.height = height + "px")
        document.body.appendChild(input)
        input.close = () => {
            const value = input.value
            game.keyboarder.on_keydownDict["Enter"] = null
            input.remove()
            hijacker.end()
            on_pressingEnter?.(value)
        }
        if (on_pressingEnter)
            game.keyboarder.on_keydownDict["Enter"] = input.close

        if (on_input) {
            input.oninput = () => on_input(input.value)
        }
        input.focus()
        return input
    }


    /**@param {Rect} sourceRect @param {function(string)} on_pressingEnter  */
    static inputBoxFromRect(sourceRect, on_pressingEnter, on_input) {
        sourceRect ??= new Rect(game.mouser.pos.x, game.mouser.pos.y, 300, 60)
        const rect = game.mouser.rectCanvasToEvent(sourceRect.copy.fitWithinAnother(game.rect))
        return GameEffects.inputBox(rect.x, rect.y,
            rect.width,
            rect.height, on_pressingEnter, on_input)
    }

    /**@param {Rect} sourceRect @param {function(string)} on_pressingEnter  */
    static inputBoxFromRectPromise(sourceRect, on_input) {
        return new Promise(resolve => {
            GameEffects.inputBoxFromRect(sourceRect, v => resolve(v), on_input)
        })
    }

    static async editJSON(objectOrTxt, forbidParseAndAssign = false) {
        const json = typeof objectOrTxt === 'string'
            ? objectOrTxt
            : JSON.stringify(objectOrTxt, null, 2)
        const rect =
            game.mouser.rectCanvasToEvent(
                new Rect(game.mouser.pos.x, game.mouser.pos.y, 1200, 30 * (1 + json.split("\n").length))
                    .fitWithinAnother(game.rect))

        const inp = GameEffects.inputBox(rect.x, rect.y, rect.width, rect.height)
        // inp.cols = Math.max(...json.split("\n").map(x => x.length)) + 10
        inp.textContent = json
        const received = await new Promise(resolve => {
            game.keyboarder.on_keydownDict["Enter"] = () => {
                if (game.keyboarder.held["Control"]) { resolve(inp.value); inp.close() }
            }
            game.keyboarder.on_keydownDict["Escape"] = () => { resolve("NOTHING"); inp.close() }
        })
        if (received === "NOTHING") return null
        if (!forbidParseAndAssign && (typeof objectOrTxt !== 'string')) {
            const parsed = JSON.parse(received)
            if (Array.isArray(objectOrTxt)) {
                objectOrTxt.length = 0
                objectOrTxt.push(...parsed)
            } else Object.assign(objectOrTxt, parsed)
        }
        return received
    }
    /**@returns {{Button & {latex: LatexManager}}} */
    static latexButton(alsoAddTEXforScripting = true) {
        const a = MM.pipe(new Button(),
            x => game.add_drawable(x)[0],
            Button.make_draggable,
            Button.make_latex,
            x => (
                x.isBlocking = true,
                x.color = "white",
                x.centeratV(game.rect.center).move(0, -100).resize(1600, 800)))
        const on_input = (str) => {
            try {
                a.latex.tex = str
            } catch (err) { console.log(err) }
        }
        const inp = GameEffects.inputBoxFromRect(MM.pipe(a.copyRect,
            x => (x.resize(a.width, 200).topat(a.bottom + 20))
        ), null, on_input)
        inp.value = String.raw`\text{sample: }\int_{-2}^8 \sqrt{\frac 4 {1-\cos^5x}}dx`
        on_input(inp.value)
        console.log(
            `How to use:
If the input contains no $ then it will be parsed as math.
Otherwise anything within $...$ is parsed as math, everything outside as text.

For complex output, best to avoid $ entirely and use \\text{} for text.`
        )

        if (alsoAddTEXforScripting) {
            window.TEX = str => a.latex.tex = str
            window.TEXTINPUTBOX = inp
        }
        game.keyboarder.denyCopyPaste = false //IMPORTANT

        a.on_click = async () => {
            const padding = 20
            const scaleFactor = 4
            const img = a.img
            const canvas = document.createElement('canvas')
            canvas.width = img.naturalWidth * scaleFactor + 2 * padding
            canvas.height = img.naturalHeight * scaleFactor + 2 * padding
            const ctx = canvas.getContext('2d')
            ctx.fillStyle = 'white'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.drawImage(img, padding, padding, img.naturalWidth * scaleFactor, img.naturalHeight * scaleFactor)
            const pngBlob = await new Promise(r => canvas.toBlob(r, 'image/png'))
            canvas.width = 0
            canvas.height = 0
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })])
            console.log("copied")
        }

        return a
    }

    /**@param {button} button @param {number} factor   */
    static magnifier(button, factor = 2) {
        button ??= new Button({ width: 500, height: 500 })
        const out = new Panel()
        out.factor = factor
        game.remove_drawable(button)
        const w = new GameWorld(button.copyRect)
        w.screenRect = button
        w.worldRect.stretch(1 / out.factor, 1 / out.factor)
        Button.make_drag_others(button, w.worldRect)

        for (let i = 0; i < game.layers.length - 1; i++) {//all but top layer are copied! avoid recursion
            w.layers[i] = game.layers[i]
        }
        button.visible = false
        game.add_drawable(out, game.layers.length - 1)
        out.components.push(w, button)
        button.isBlocking = true
        return out
    }


    /**@returns {GameWorld & {close:Function, promise: function():Promise,yes:Button, no:Button, label:Button, button:Button}} */
    static confirmBox(txt, {
        on_yes = null, yes: yesTxt = "Yes", no: noTxt = "No", on_no = null, on_close = null,
        sizeFrac = [.5, .3],
        draggable = false,
        buttonColor = "linen", yesColor = "lightgreen", noColor = "lightsalmon"
    } = {}) {
        const button = Button.fromRect(game.rect.copy.stretch(...sizeFrac))
        button.isBlocking = true
        button.outline = 3
        const w = new GameWorld(button.copyRect)
        const [label, low] = button.splitRow(.6, .4).map(Button.fromRect).map(x => (x.fontSize = 48, x))
        label.transparent = true
        label.txt = txt
        const [yes, no] = Array(2).fill().map(() => low.copy)
        Rect.packArray([yes, no], low.splitGrid(1, 2).flat().map(x => x.stretch(.8, .8)), true)
        yes.txt = yesTxt
        no.txt = noTxt
            ;
        [button, yes, no].forEach(Button.make_roundedRect)
        button.radius = yes.radius
        Button.make_anchor(button, [yes, no, label, w.screenRect, w.worldRect])
        if (draggable) Button.make_draggable(button)

        button.color = buttonColor
        yes.color = yesColor
        no.color = noColor

        game.add_drawable(w, 8)
        const close = () => { game.remove_drawables_batch(w); on_close?.() }
        w.close = close
        w.yes = yes
        w.no = no
        w.label = label
        w.button = button
        w.add_drawable([button, label, yes, no])

        w.tag = "confirmBox"
        w.isBlocking = true
        w.promise = () => new Promise((resolve, reject) => {
            yes.on_release = () => {
                close()
                on_yes?.()
                resolve()
            }
            no.on_release = () => {
                close()
                on_no?.()
                reject()
            }
        })

        return w
    }



    static getStarDrawable({
        width = 1920 + 400, height = 1080 + 400,
        starCount = 220
    } = {}) {
        const stars = []
        for (let i = 0; i < starCount; i++) {
            stars.push({
                x: MM.random(0, width),
                y: MM.random(0, height),
                phase: MM.random(0, TWOPI),
                freq: TWOPI / 1000 * MM.random(0.1, 1),
                size: MM.random(.8, 2.8)
            })
        }
        return {
            baseOffsetX: -200,
            baseOffsetY: -200,
            offsetX: 0,
            offsetY: 0,
            stars,
            visible: true,
            visibleStars: true,
            draw(ctx) {
                if (!this.visible) return
                ctx.fillStyle = "rgb(0,0,12)"
                ctx.fillRect(0, 0, width, height)
                if (!this.visibleStars) return
                stars.forEach(u => {
                    ctx.beginPath()
                    ctx.arc(u.x + this.offsetX, u.y + this.offsetY, u.size, 0, TWOPI)
                    ctx.fillStyle = `rgba(255,255,255,${(Math.sin(Date.now() * u.freq + u.phase) + 1) / 2 * 0.7 + 0.3})`
                    ctx.fill()
                })
            },

        }
    }

    static clickMeFourTimes() {
        return new Promise(resolve => {
            const bg = Button.fromRectShallow(game.rect, { color: "linen", isBlocking: true })
            game.add_drawable(bg, 9)
            const four = Array(4).fill().map(_ => new Button({ width: game.WIDTH / 2, height: game.HEIGHT / 2, x: 0, y: 0, txt: "Click me!" }))
            four[1].rightat(game.rect.right)
            four[2].rightat(game.rect.right)
            four[2].bottomat(game.rect.bottom)
            four[3].bottomat(game.rect.bottom)
            game.add_drawable(four, 9)
            four.forEach(x => x.deactivate())
            four[0].activate()
            const fs = () => MM.toggleFullscreen(true)
            four.slice(0, -1).forEach((x, i) => x.on_release = () => {
                x.deactivate(); four[i + 1].activate(); fs();
                game.mouser.on_release_once = fs
                game.mouser.on_click_once = fs
                if (i == 0) game.canvas.addEventListener('click', () => MM.toggleFullscreen(true), { once: true })
            })
            four[3].on_release = () => {
                game.remove_drawables_batch(four.concat(bg))
                resolve()
            }
        })
    }

    static async insistOnFullscreen(howmanytimes = 5) {
        while (howmanytimes-- > 0) {
            try {
                await new Promise(resolve => {
                    game.mouser.on_release_once = () => {
                        MM.toggleFullscreen(true)
                        resolve()
                    }
                })
            } catch { }
        }
    }

    /**
     * @param {string[]} options
     * @param {Object} [optional={}] 
     * @param {string} [optional.topText="Your name:"] 
     * @param {number} [optional.layer=8] 
     * @param {Button} [optional.moreButtonSettings={}]  
     * @param {boolean} [optional.doNotConfirm=false]
     * @param {string} [optional.confirmText="Are you really?"]
     * @param {string} [optional.confirmTextAfter="?"]
     * @returns {{ promise: ()=>Promise<string; buts: Button[]; top: Button; fm: Malleable }} 
     */
    static nameSelect(options, {
        topText = "Your name:", layer = 7, moreButtonSettings = {},
        doNotConfirm = false,
        confirmText = "Are you really", confirmTextAfter = "?"
    } = {}) {
        const fm = new Panel()
        fm.push(Button.fromRect(game.rect, { isBlocking: true, color: "linen" }))
        game.add_drawable(fm, layer)
        const lab = new Button({ x: 0, y: 0, width: game.rect.width, height: 200, fontSize: 40, color: "lightgray", txt: topText })
        fm.push(lab)
        const sq = Math.ceil(Math.sqrt(options.length))
        const buts = game.rect.copy.stretch(1, .8).bottomat(game.rect.bottom)
            .splitGrid(sq, sq).flat().slice(0, options.length)
            .map(x => Button.fromRect(x))
            .map(x => x.stretch(.9, .9))
        let canClick = true
        const promBefore = new Promise(resolve =>
            buts.forEach((x, i) => {
                fm.push(x)
                x.fontSize = 40
                x.color = "lightgray"
                Object.assign(x, moreButtonSettings)
                x.txt = options[i]
                x.tag = options[i]
                x.on_release = () => {
                    if (!canClick) return
                    canClick = false
                    if (doNotConfirm) {
                        game.remove_drawable(fm)
                        return resolve(x.tag)
                    }
                    const cb = GameEffects.confirmBox((confirmText ? confirmText + " " : "") + options[i] + confirmTextAfter)
                    cb.promise().then(() => {
                        game.remove_drawable(fm)
                        resolve(x.tag)
                    }).catch(() => canClick = true)
                }
            })
        )
        const promise = () => promBefore
        return { promise, buts, top: lab, fm }
    }

    /**@returns {HTMLDivElement & {close:function}} */
    static pipDiv(htmlContent = "hey", {
        closeOnClick = false, closeOnDoubleClick = false,
        on_close = null
    } = {}) {
        const pip = document.createElement('div')
        pip.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: white;
        z-index: 1000;
        overflow: auto;
        padding: 20px;
        box-sizing: border-box;
        display: inline-block;
    `
        pip.innerHTML = htmlContent
        document.body.appendChild(pip)

        const close = () => {
            on_close?.()
            pip.remove()
            game.mouser.whereIsCanvas()
        }

        if (closeOnDoubleClick)
            pip.ondblclick = close
        if (closeOnClick)
            pip.onclick = close

        pip.close = close
        return pip
    }






    /**@param {Rect[]} rects  */
    static balls(rects, {
        number = 400,
        backgroundRect = game.rect.copy,
        gravity = 0.001,
        dampFactor = 0.95,
        layer = 4
    } = {}) {
        const circles = new Set(
            Array(number).fill().map(_ => ({
                x: MM.randomInt(0, game.WIDTH),
                y: 16,
                radius: MM.randomInt(2, 15),
                vx: MM.random(-0.5, 0.5),
                vy: MM.random(-0.5, 0.5),
                color: `hsl(${MM.randomInt(0, 360)},100%,50%)`,
                draw(ctx) { MM.drawCircle(ctx, this.x, this.y, this.radius, { ...this }) }
            }))
        )
        const bg = backgroundRect
        const circlesDrawable = {
            update(dt) {
                for (let c of circles) {
                    c.vy += gravity * dt;
                    c.x += c.vx * dt;
                    c.y += c.vy * dt;
                    for (let r of rects) {
                        let cx = Math.max(r.x, Math.min(c.x, r.x + r.width));
                        let cy = Math.max(r.y, Math.min(c.y, r.y + r.height));
                        let dx = c.x - cx;
                        let dy = c.y - cy;
                        let dist = Math.hypot(dx, dy);
                        if (dist < c.radius) {
                            let angle = Math.atan2(dy, dx);
                            c.x = cx + Math.cos(angle) * c.radius;
                            c.y = cy + Math.sin(angle) * c.radius;
                            let nx = dx / dist;
                            let ny = dy / dist;
                            let dot = c.vx * nx + c.vy * ny;
                            c.vx -= 2 * dot * nx;
                            c.vy -= 2 * dot * ny;
                        }
                    }
                    let anyBoundaryHit = false
                    const left = bg.x + c.radius
                    const right = bg.x + bg.width - c.radius
                    const top = bg.y + c.radius
                    const bottom = bg.y + bg.height - c.radius
                    if (c.x <= left) { c.x = left; c.vx = -c.vx; anyBoundaryHit = true }
                    if (c.x >= right) { c.x = right; c.vx = -c.vx; anyBoundaryHit = true }
                    if (c.y <= top) { c.y = top; c.vy = -c.vy; anyBoundaryHit = true }
                    if (c.y >= bottom) { c.y = bottom; c.vy = -c.vy; anyBoundaryHit = true }
                    if (anyBoundaryHit) { c.vx *= dampFactor; c.vy *= dampFactor }
                    if (!Number.isFinite(c.x) || !Number.isFinite(c.y) || !Number.isFinite(c.vx) || !Number.isFinite(c.vy)) {
                        circles.delete(c)
                    }

                }
            },
            draw(ctx) {
                circles.forEach(c => c.draw(ctx))
            },
        }

        game.add_drawable(circlesDrawable, layer)

        return { circles, circlesDrawable, rects }
    }



    static disconnectedIndicator() {
        const dc = new Button()
        dc.height = 50
        dc.width = 1200
        dc.topat(0)
        dc.color = "red"
        dc.centeratX(game.WIDTH / 2)
        dc.txt = "LOST CONNECTION. Ask teacher for help"
        dc.fontSize = 48
        chat.on_disconnect = () => dc.activate()
        chat.on_join = () => dc.deactivate()
        if (chat.isConnected) dc.deactivate()
        game.add_drawable(dc, 9)
    }
}
//#endregion