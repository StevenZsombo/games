const TWOPI = Math.PI * 2
const ONEDEG = Math.PI / 180
const PI = Math.PI
const HALFPI = Math.PI / 2
const NINETYDEG = Math.PI / 2
const SIXHOURS = 6 * 60 * 60 * 1000
const SQRT2 = Math.SQRT2


//#region Rect
class Rect {

	constructor(x, y, width, height) {
		this.x = x ?? 50
		this.y = y ?? 50
		this.width = width ?? 100
		this.height = height ?? 100
		return this
	}

	//getters
	get size() {
		return {
			width: this.width,
			height: this.height
		}
	}

	get left() {
		return this.x
	}
	get right() {
		return this.x + this.width
	}
	get top() {
		return this.y
	}
	get bottom() {
		return this.y + this.height
	}
	get centerX() {
		return this.x + this.width / 2
	}
	get centerY() {
		return this.y + this.height / 2
	}
	get center() {
		return {
			x: this.x + this.width / 2,
			y: this.y + this.height / 2
		}
	}
	get centerXY() {
		return [this.x + this.width / 2, this.y + this.height / 2]
	}
	get cx() {
		return this.x + this.width / 2
	}
	set cx(v) { this.centeratX(v) }
	get cy() {
		return this.y + this.height / 2
	}
	set cy(v) { this.centeratY(v) }
	get topleft() {
		return {
			x: this.x,
			y: this.y
		}
	}
	get topright() {
		return {
			x: this.x + this.width,
			y: this.y
		}
	}
	get bottomleft() {
		return {
			x: this.x,
			y: this.y + this.height
		}
	}
	get bottomright() {
		return {
			x: this.x + this.width,
			y: this.y + this.height
		}
	}

	leftat(value) {
		this.x = value
		return this
	}
	rightat(value) {
		this.x = value - this.width
		return this
	}
	topat(value) {
		this.y = value
		return this
	}
	bottomat(value) {
		this.y = value - this.height
		return this
	}
	rightstretchat(value) {
		this.width = value - this.x
		return this
	}
	bottomstretchat(value) {
		this.height = value - this.y
		return this
	}
	untangle() {
		if (this.width < 0) this.x += this.width, this.width = -this.width
		if (this.height < 0) this.y += this.height, this.height = -this.height
		return this
	}
	topleftat(x, y) {
		this.x = x
		this.y = y
		return this
	}
	topleftatV({ x, y } = {}) {
		this.x = x
		this.y = y
		return this
	}
	bottomrightstretchat(x, y) {
		this.rightstretchat(x)
		this.bottomstretchat(y)
		return this
	}
	bottomrightstretchatV({ x, y } = {}) {
		return this.bottomrightstretchat(x, y)
	}
	/*
	toprightat(x, y) {
		this.x = x - this.width
		this.y = y
		return this
	}
	bottomleftat(x, y) {
		this.x = x
		this.y = y - this.height
		return this
	}
	bottomrightat(x, y) {
		this.x = x - this.width
		this.y = y - this.height
		return this
	}*/ //DEPR

	centerat(x, y) {
		this.x = x - this.width / 2
		this.y = y - this.height / 2
		return this
	}
	centeratX(x) {
		this.x = x - this.width / 2
		return this
	}
	centeratY(y) {
		this.y = y - this.height / 2
		return this
	}

	centeratV({ x, y }) {
		return this.centerat(x, y)
	}

	centerinRect(rect) {
		const { x, y } = rect.center
		this.centerat(x, y)
		return this
	}
	putOver(rect) {
		const { x, y, width, height } = rect
		Object.assign(this, { x, y, width, height })
		return this
	}

	draw(screen, color = 'purple', fill = true) {
		if (fill) {
			screen.fillStyle = color
			screen.fillRect(this.x, this.y, this.width, this.height)
		} else {
			//!fill
			screen.strokeStyle = color
			screen.strokeRect(this.x, this.y, this.width, this.height)
		}
	}

	collidepoint(x, y) {
		return x >= this.x && x <= this.x + this.width && y >= this.y && y <= this.y + this.height
	}

	colliderect(rect) {
		return this !== rect && this.x < rect.x + rect.width && this.x + this.width > rect.x && this.y < rect.y + rect.height && this.y + this.height > rect.y
	}

	move(dx, dy) {
		this.x += dx
		this.y += dy
		return this
	}
	moveFrac(fracX, fracY) {
		this.x += fracX * this.width
		this.y += fracY * this.height
	}

	inflate(dw, dh) {
		this.x -= dw / 2
		this.y -= dh / 2
		this.width += dw
		this.height += dh
		return this
	}

	stretch(fw, fh) {
		fw ||= 1
		fh ||= 1
		const { x, y } = this.center
		this.width = this.width * fw
		this.height = this.height * fh
		this.centerat(x, y)
		return this
	}

	resize(w, h) {
		const { x, y } = this.center
		if (w != null) this.width = w
		if (h != null) this.height = h
		this.centerat(x, y)
		return this
	}
	resizeFixed(w, h, fixedX, fixedY) {
		const scaleX = w != null ? w / this.width : 1
		const scaleY = h != null ? h / this.height : 1
		this.x = fixedX - (fixedX - this.x) * scaleX
		this.y = fixedY - (fixedY - this.y) * scaleY
		w != null && (this.width = w)
		h != null && (this.height = h)
		return this
	}

	zoom(x, y, factorX, factorY) {
		const fracX = (x - this.x) / this.width
		const fracY = (y - this.y) / this.height
		this.width *= factorX
		this.height *= factorY
		this.x = x - this.width * fracX
		this.y = y - this.height * fracY
	}


	spread(x, y, spreadFactorX, spreadFactorY) {
		//spread out, similar to enlargement, from center point x,y
		const dx = (this.center.x - x) * (spreadFactorX - 1)
		const dy = (this.center.y - y) * (spreadFactorY - 1)
		this.move(dx, dy)
		return this
	}

	shrinkToSquare(enlargeInstead = false) {
		const { x, y } = this.center
		const smaller = enlargeInstead ? Math.max(this.width, this.height) : Math.min(this.width, this.height)
		this.width = smaller
		this.height = smaller
		this.centerat(x, y)
		return this
	}

	deflate(dw, dh) {
		return this.inflate(-dw, -dh)
	}


	cornersV() {
		return [this.topleft, this.topright, this.bottomright, this.bottomleft]
	}

	cornerRectsInside(
		{ width = 50, height = 50 } = {},
		spreadFactor = 1
	) {
		const four = Array(4).fill().map(_ => new Rect(this.x, this.y
			, width, height))
		four[1].rightat(this.right)
		four[2].rightat(this.right)
		four[2].bottomat(this.bottom)
		four[3].bottomat(this.bottom)
		if (spreadFactor !== 1)
			four.forEach(x => x.spread(this.centerX, this.centerY, spreadFactor, spreadFactor))
		return four
	}

	cornerRectsOnVertex(
		{ width = 50, height = 50 } = {},
		spreadFactor = 1
	) {
		const four = Array(4).fill().map(_ => new Rect(this.x - width / 2, this.y - height / 2
			, width, height))
		four[1].rightat(this.right + width / 2)
		four[2].rightat(this.right + width / 2)
		four[2].bottomat(this.bottom + height / 2)
		four[3].bottomat(this.bottom + height / 2)
		if (spreadFactor !== 1)
			four.forEach(x => x.spread(this.centerX, this.centerY, spreadFactor, spreadFactor))
		return four
	}






	/**
	 * @param {number} x @param {number} y
	 * @returns {{x: number, y: number, leftOut: boolean, rightOut: boolean, topOut: boolean, bottomOut: boolean, anyOut: boolean}}
	 */
	boundWithinInfo(x, y) {
		let retX, retY
		let { left, right, top, bottom } = this
		const leftOut = x < left
		const rightOut = x > right
		const topOut = y < top
		const bottomOut = y > bottom
		retX = leftOut ? left : (rightOut ? right : x)
		retY = topOut ? top : (bottomOut ? bottom : y)
		return {
			x: retX,
			y: retY,
			leftOut: leftOut,
			rightOut: rightOut,
			topOut: topOut,
			bottomOut: bottomOut,
			anyOut: leftOut || rightOut || topOut || bottomOut
		}
	}

	/**
	  * @param {Rect} rect
	  * @returns {{leftIn: boolean, rightIn: boolean, topIn: boolean, bottomIn: boolean}}
	  */
	collideRectInfo(rect) {
		const { left, right, top, bottom } = this
		const leftIn = rect.left < left && left < rect.right
		const rightIn = rect.left < right && right < rect.right
		const topIn = rect.top < top && top < rect.bottom
		const bottomIn = rect.top < bottom && bottom < rect.bottom
		//const anyIn = this.colliderect(rect)
		//if (anyIn) return { anyIn, leftIn, rightIn, topIn, bottomIn }
		return { leftIn, rightIn, topIn, bottomIn }
	}


	/**
	 * @param {number} x @param {number} y the line segment from (x,y)
	 * @param {number} u @param {number} w to (u,w)
	 * @returns {{collide: boolean, x: number, y: number, t: number, leftIn: boolean, rightIn: boolean, topIn: boolean, bottomIn: boolean}}
	 */
	collideLineRectInfo(x, y, u, w) {
		const left = this.x, right = this.x + this.width, top = this.y, bottom = this.y + this.height
		const edges = [[left, top, right, top], [right, top, right, bottom], [right, bottom, left, bottom], [left, bottom, left, top]]
		let best = null
		let minDist = Infinity
		let edgeHit = -1
		let bestT = 0
		const dxLine = u - x, dyLine = w - y
		for (let i = 0; i < 4; i++) {
			const e = edges[i]
			const dxEdge = e[2] - e[0], dyEdge = e[3] - e[1]
			const den = dxLine * dyEdge - dyLine * dxEdge
			if (den === 0) continue
			const t = ((x - e[0]) * dyEdge - (y - e[1]) * dxEdge) / den
			if (t < 0 || t > 1) continue
			const s = -(dxLine * (y - e[1]) - dyLine * (x - e[0])) / den
			if (s < 0 || s > 1) continue
			const px = x + t * dxLine
			const py = y + t * dyLine
			const dx = px - x
			const dy = py - y
			const dist = dx * dx + dy * dy
			if (dist < minDist) {
				minDist = dist
				best = { x: px, y: py }
				edgeHit = i
				bestT = t
			}
		}
		return {
			collide: best !== null,
			x: best?.x, y: best?.y,
			t: bestT,
			leftIn: edgeHit === 3, rightIn: edgeHit === 1, topIn: edgeHit === 0, bottomIn: edgeHit === 2
		}
	}
	/**
	 * @param {Rect} wall
	 * @param {number} vx - velocity in x direction
	 * @param {number} vy - velocity in y direction
	 * @returns {{collide: boolean, vx: number, vy: number}}
	 */
	collideCrashIntoWallVelocity(wall, vx, vy) {
		if (vx === 0 && vy === 0) return { collide: false, vx: 0, vy: 0 }
		const info = wall.collideLineRectInfo(this.x, this.y, this.x + vx, this.y + vy)
		if (!info.collide) return { collide: false, vx, vy }
		const stopX = info.leftIn ? Math.min(vx * info.t, 0) : info.rightIn ? Math.max(vx * info.t, 0) : vx * info.t
		const stopY = info.topIn ? Math.min(vy * info.t, 0) : info.bottomIn ? Math.max(vy * info.t, 0) : vy * info.t
		return { collide: true, vx: stopX, vy: stopY }
	}





	/**@param {Rect} other  */
	fitWithinAnother(other) {
		if (this.width > other.width) this.width = other.width
		if (this.height > other.height) this.height = other.height
		if (this.left < other.left) this.leftat(other.left)
		if (this.top < other.top) this.topat(other.top)
		if (this.right > other.right) this.rightat(other.right)
		if (this.bottom > other.bottom) this.bottomat(other.bottom)
		return this
	}
	/** @param {Rect} other */
	pushWithinAnother(other) {
		if (this.x < other.x) this.x = other.x
		else if (this.x + this.width > other.x + other.width) this.x = other.x + other.width - this.width
		if (this.y < other.y) this.y = other.y
		else if (this.y + this.height > other.y + other.height) this.y = other.y + other.height - this.height
		return this
	}
	/** @param {Rect} other */
	isWithinAnother(other) {
		return this.x >= other.x &&
			this.y >= other.y &&
			this.x + this.width <= other.x + other.width &&
			this.y + this.height <= other.y + other.height
	}
	/** @param {Rect} other */
	fitOutsideAnother(other) {
		if (!this.colliderect(other)) return this
		const overlapLeft = this.right - other.left
		const overlapRight = other.right - this.left
		const overlapTop = this.bottom - other.top
		const overlapBottom = other.bottom - this.top
		const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom)
		if (minOverlap === overlapLeft) this.rightat(other.left)
		else if (minOverlap === overlapRight) this.leftat(other.right)
		else if (minOverlap === overlapTop) this.bottomat(other.top)
		else this.topat(other.bottom)
		return this
	}
	/** @param {Rect} other */
	moveToContain(other) {
		if (other.left < this.left) this.move(other.left - this.left, 0)
		else if (other.right > this.right) this.move(other.right - this.right, 0)
		if (other.top < this.top) this.move(0, other.top - this.top)
		else if (other.bottom > this.bottom) this.move(0, other.bottom - this.bottom)
		return this
	}

	/**@param {Rect} other  */
	scaleWithinAnother(other) {
		let { width, height } = this
		width = width * other.height / height
		height = other.height
		if (width > other.width) {
			height = height * other.width / width
			width = other.width
		}
		this.width = width
		this.height = height
		this.centerinRect(other)
	}

	get copy() {
		return new Rect(this.x, this.y, this.width, this.height)
	}

	get XYWHarray() {
		return [this.x, this.y, this.width, this.height]
	}
	get XYWHobject() {
		return { x: this.x, y: this.y, width: this.width, height: this.height }
	}


	static packArray(rectsToMove, destinationRects, alsoResize = false) {
		rectsToMove.forEach((b, i) => {
			b.centerinRect(destinationRects[i])
			alsoResize && b.resize(destinationRects[i].width, destinationRects[i].height)
		})
	}

	/**
	 * @param {Rect[]} rectsToMove
	 * @param {Rect[]} destinationRect
	 * @param {number|"justify"} [gapSizeOrJustify=30]
	 * @param {"t"|"m"|"b"} [alignTMB="t"]
	 * @param {boolean} [alsoResize=false]
	 */
	static packRow(rectsToMove, destinationRect, gapSizeOrJustify = 30, alignTMB = "t", alsoResize = false) {
		if (gapSizeOrJustify === "justify" && rectsToMove.length >= 1)
			gapSizeOrJustify =
				(destinationRect.width - rectsToMove.reduce((s, t) => s + t.width, 0)) / (rectsToMove.length - 1)

		rectsToMove.forEach((x, i) => {
			x.leftat(i == 0 ? destinationRect.left : rectsToMove[i - 1].right + gapSizeOrJustify)
			if (alsoResize) x.height = destinationRect.height
			if (alignTMB == "t" || alignTMB == "top") x.topat(destinationRect.top)
			if (alignTMB == "m" || alignTMB == "middle") x.centeratY(destinationRect.centerY)
			if (alignTMB == "b" || alignTMB == "bottom") x.bottomat(destinationRect.bottom)
		})
	}

	/**
	 * @param {Rect} rectsToMove
	 * @param {Rect} destinationRect
	 * @param {number|"justify"} [gapSizeOrJustify=30]
	 * @param {"l"|"c"|"r"} [alignLCR="l"]
	 * @param {boolean} [alsoResize=false]
	 */
	static packCol(rectsToMove, destinationRect, gapSizeOrJustify = 30, alignLCR = "l", alsoResize = false) {
		if (gapSizeOrJustify === "justify" && rectsToMove.length >= 1)
			gapSizeOrJustify =
				(destinationRect.height - rectsToMove.reduce((s, t) => s + t.height, 0)) / (rectsToMove.length - 1)
		rectsToMove.forEach((x, i) => {
			x.topat(i == 0 ? destinationRect.top : rectsToMove[i - 1].bottom + gapSizeOrJustify)
			if (alsoResize) x.width = destinationRect.width
			if (alignLCR == "l" || alignLCR == "left") x.leftat(destinationRect.left)
			if (alignLCR == "c" || alignLCR == "center") x.centeratX(destinationRect.centerX)
			if (alignLCR == "r" || alignLCR == "right") x.rightat(destinationRect.right)
		})
	}


	splitCell(i, j, toti, totj, jspan = 1, ispan = 1) {
		if (i > 0) { i-- } else { i += toti }
		if (j > 0) { j-- } else { j += totj }
		//one-indexed for ease of use (like a matrix)
		const w = this.width / totj
		const h = this.height / toti
		return new Rect(this.x + j * w, this.y + i * h, w * jspan, h * ispan)
	}

	splitCol(...weights) {
		const totj = MM.sum(weights)
		const w = this.width / totj
		const result = []
		let k = 0
		for (let c of weights) {
			result.push(new Rect(this.x + k * w, this.y, c * w, this.height))
			k += c
		}
		return result
	}

	splitRow(...weights) {
		const toti = MM.sum(weights)
		const h = this.height / toti
		const result = []
		let k = 0
		for (let c of weights) {
			result.push(new Rect(this.x, this.y + k * h, this.width, c * h))
			k += c
		}
		return result
	}

	/**
	 * @param {number} rows
	 * @param {number} cols
	 * @returns {Rect[][]} 
	 */
	splitGrid(rows, cols) {
		return this.splitGridWeight(Array(cols).fill(1), Array(rows).fill(1))
	}

	/**
	 * @param {number[]} [colWeights=[1]]
	 * @param {number[]} [rowWeights=[1]]
	 * @returns {Rect[][]} 
	 */
	splitGridWeight(colWeights = [1], rowWeights = [1]) {
		return this.splitRow(...rowWeights).map(r => r.splitCol(...colWeights))
	}

	splitGridSquare(numberOfCells) {
		const sq = Math.ceil(Math.sqrt(numberOfCells))
		return this.splitGrid(sq, sq).flat().slice(0, numberOfCells)
	}



}
//#endregion
//#region Clickable
class Clickable extends Rect {
	constructor(options = {}) {
		super(options.x, options.y, options.width, options.height)
		this.on_click = null
		this.on_release = null
		this.on_hover = null
		this.on_enter = null
		this.on_leave = null
		this.on_drag = null
		this.on_drag_more = null
		this.on_hold = null
		this.on_wheel = null
		this._drag_force_within = false //won't let the button separate from mouse while dragging
		this.just_entered = false
		this.last_clicked = null
		this.last_held = null
		this.interactable = true
		this.clickable = true
		this.isBlocking = false //whether it blocks when clicked or not
		Object.assign(this, options)
	}
	/**@param {CheckParamsObj}*/
	check(checkParamsObj) {
		const { x, y, clicked, released, held, wheel } = checkParamsObj

		if (!this.interactable || x === null || y === null) { //if not interactable then return
			return false
		}
		const pos = { x, y }
		let within = this.collidepoint(x, y) || (this._drag_force_within && this.last_clicked) //could demand this is the last_clicked
		//will be declared as true while dragging
		if (within) {
			this.on_hover?.(pos)
		}
		if (within && !this.just_entered) {
			this.just_entered = true //could add a flag for hover over time effects
			this.on_enter?.(pos)
		}
		if (!within && this.just_entered) {
			this.just_entered = false
			this.on_leave?.(pos)
		}
		if (released && within) {
			this.on_release?.(pos)
		}
		if (clicked && within) {
			this.last_clicked = pos
			this.last_held = pos
			this.clickable && this.on_click?.(pos)
		}
		if (held && within) {
			this.on_hold?.(pos)
			//this.last_clicked && this.on_drag?.(pos) //drag means you clicked and now you hold
			if (this.last_clicked) {
				this.on_drag?.(pos)
				this.on_drag_more?.(pos)
			}
			this.last_held = pos
		}
		if (wheel && within) {
			this.on_wheel?.(wheel, pos)
		}
		//NOT SURE IF THIS IS OKAY, BEEN A LONG TIME
		if (!within) {
			this.last_clicked = null
			this.just_entered = false
		}
		if (released) { //log releases anyways
			this.last_clicked = null
			this.last_held = null
		} //MIGHTVE MESSED UP BIG TIME??? ****************************#############@@@@@@@@@@
		return within
	}

	eraseClickables() {
		this.on_click = null
		this.on_release = null
		this.on_hover = null
		this.on_enter = null
		this.on_leave = null
		this.on_drag = null
		this.on_drag_more = null
		this.on_hold = null
		this.on_wheel = null
		this._drag_force_within = false //won't let the button separate from mouse while dragging
		this.just_entered = false
		this.last_clicked = null
		this.last_held = null
		this.interactable = true
		this.clickable = true
		this.isBlocking = false //whether it blocks when clicked or not
	}

}
//#endregion
//#region Button
class Button extends Clickable {
	/**@param {Button} [options]  */
	constructor(options = {}) {
		super(options)
		/**@type {string} */
		this.txt = null //txtmult by default
		this.dynamicText = null //can be any function; might be bad practice, as it is called as part of the draw function isntead of update but whatevs
		this.fontSize = 24
		this.font_color = "black"
		this.font_font = "mySerif" //can override from CSS
		this.fontScale = 1
		/**@type {{textBaseline:"top"|"middle"|"bottom",textAlign:"left"|"right"|"center"}} */
		this.textSettings = {}
		this.outline = 2
		this.outline_color = "black"
		this.color = "gray"
		this.dynamicColor = null //can be any function
		this.transparent = false
		this.selected = false
		this.selected_color = "orange"
		this.hover_color = null
		this.hover_selected_color = null
		this.visible = true
		this.tag = ""
		this.img = null
		this.imgScale = 0 //0 for fitting in the button, number for scaling
		this.opacity = 0
		this.rad = 0

		Object.assign(this, options)

	}

	get copy() {
		return new Button({ ...this })
	}

	get copyRect() {
		return new Rect(this.x, this.y, this.width, this.height)
	}
	/**@param {Rect} rect @param {Button} [kwargs={}]   */
	static fromRect(rect, kwargs = {}) {
		const tobuild = { ...kwargs, ...rect }
		return new Button(tobuild)
	}
	/**@param {Rect} rect @param {Button} [kwargs={}]   */
	static fromRectShallow(rect, kwargs = {}) {
		const { x, y, width, height } = rect
		return new Button({ x, y, width, height, ...kwargs })
	}
	/**@param {Button} but @param {Button} [kwargs={}]   */
	static fromButton(but, kwargs = {}) {
		let temp = but.copy
		Object.assign(temp, kwargs)
		return temp

	}

	get deg() {
		return this.rad / ONEDEG
	}
	set deg(degree) {
		this.rad = degree * ONEDEG
	}

	collidepoint(x, y) {
		if (!this.rad) { //non-rotated rectangle
			return this.collidePointDefault(x, y)
		} else { //rotated rectangle
			return this.collidepointRotated(x, y, this.rad)
		}
	}

	collidePointDefault(x, y) {
		return super.collidepoint(x, y)
	}

	collidepointRotated(x, y, rad) {
		const [c, s] = [Math.cos(rad), Math.sin(rad)]
		const [dx, dy] = [x - this.centerX, y - this.centerY]
		const [nx, ny] = [this.centerX + dx * c + dy * s, this.centerY - dx * s + dy * c]
		return this.collidePointDefault(nx, ny)
	}
	/**@param {RenderingContext} screen  */
	draw(screen) {
		if (!this.visible) return
		this.draw_before?.(screen)
		if (this.rad) { //context is restored below
			screen.save()
			MM.RotateContext(screen, this.rad, this.centerX, this.centerY)
		}
		if (!this.transparent && this.outline) {
			this.draw_outline(screen)
		}
		if (!this.transparent) {
			let draw_color
			if (this.dynamicColor) {
				draw_color = this.dynamicColor()
			} else if (this.selected) {
				//selected
				if (this.just_entered && this.hover_selected_color) {
					draw_color = this.hover_selected_color
				} else {
					draw_color = this.selected_color
				}
			} else if (this.hover_color && this.just_entered) {
				//not selected
				draw_color = this.hover_color
			} else {
				draw_color = this.color
			}
			this.draw_color = draw_color
			this.draw_background(screen)
		}
		if (this.img != null) {
			this.draw_image(screen)
		}
		if (this.dynamicText) { this.txt = this.dynamicText() }
		if (this.txt != null) {
			this.draw_text(screen)
		}
		this.draw_more_in_rad?.(screen)
		if (this.rad) {
			screen.restore() //started above, should go at the end
		}
		this.draw_more?.(screen)


	}

	draw_background(screen) {
		MM.fillRect(screen, this.x, this.y, this.width, this.height, {
			color: this.draw_color,
			opacity: this.opacity
		})
	}
	draw_outline(screen) {
		MM.drawRect(screen, this.x, this.y, this.width, this.height, {
			color: this.outline_color,
			lineWidth: this.outline,
			opacity: this.opacity
		})
	}
	draw_image(screen) {
		MM.drawImage(screen, this.img, this, this.opacity, this.rad, this.imgScale)
	}
	/**@param {RenderingContext} screen  */
	draw_image_noAA(screen) {
		screen.imageSmoothingEnabled = false
		MM.drawImage(screen, this.img, this, this.opacity, this.rad, this.imgScale)
		screen.imageSmoothingEnabled = univ.imageSmoothingEnabled
	}

	draw_before = null
	draw_more = null
	draw_more_in_rad = null

	draw_text(screen) {
		MM.drawText(screen, this.txt, this, {
			fontSize: this.fontSize,
			font: this.font_font,
			color: this.font_color,
			opacity: this.opacity,
			...this.textSettings
		})
	}
	draw_text_colored(screen) {
		MM.drawTextColored(screen, this.txt, this, {
			fontSize: this.fontSize,
			font: this.font_font
		})
	}


	flip_selected() {
		this.selected = !this.selected
	}
	resizeToMatchImageSize() {
		if (!this.img) {
			console.error("Button has no image", this)
			return
		}
		this.resize(this.img.width, this.img.height)
		this.imgScale = 1
	}




	/** @param {Button} button @param {boolean} [preservePreviousFunction=false] @returns {Button} */
	static make_checkbox(button, preservePreviousFunction = false) {
		if (preservePreviousFunction) {
			button.on_click = MM.extFunc(button.on_click, button.flip_selected.bind(button))
		} else {
			button.on_click = button.flip_selected.bind(button)
		}
		button.hover_color ??= "pink"
		return button
	}

	/** @param {Array<Button>} buttons @param {boolean} [preservePreviousFunction=false] @returns {{buttons: Button[], selected: Button}} */
	static make_radio(buttons, preservePreviousFunction = false) {
		let radio_group = {
			buttons: buttons,
			selected: buttons[0]
		}
		radio_group.buttons.forEach(b => b.selected = (b === radio_group.selected))
		for (let b of buttons) {
			const wanted = function () {
				buttons.forEach(a => {
					a.selected = (a === b)
				}
				)
				radio_group.selected = b
			}
			if (preservePreviousFunction) {
				b.on_click = MM.extFunc(b.on_click, wanted)
			} else {
				b.on_click = wanted
			}
			b.hover_color ??= "pink"
			b.selected_color ??= "orange"

		}
		return radio_group
	}
	/**@param {Button} button @returns {Button} */
	static make_text_colored(button) {
		button.draw_text = button.draw_text_colored
		return button
	}

	/** @param {Button} button @returns {Button} */
	static make_draggable(button) {
		button.on_drag = function (pos) {
			this.move(pos.x - this.last_held.x, pos.y - this.last_held.y)
		}
		button._drag_force_within = true
		return button
	}

	/** @param {Button} button @param {Button[]} others @param {boolean} [doNotDragSelf=false] @returns {Button & {drag_others_list: Button[]}} */
	static make_drag_others(button, others, doNotDragSelf = false) {
		others ??= []
		if (!Array.isArray(others)) others = [others]
		button.drag_others_list ??= []
		button.drag_others_list.push(...(others.filter(x => x !== button)))
		button.on_drag = function (pos) {
			this.drag_others_list.forEach(b => {
				b.move(pos.x - button.last_held.x, pos.y - button.last_held.y)
			})
			if (!doNotDragSelf)
				this.move(pos.x - this.last_held.x, pos.y - this.last_held.y)
		}
		button._drag_force_within = true
		return button
	}

	/** @param {Button} button @param {number[]} polyXYXYXY @returns {Button & {polyXYXYXY: number[]}} */
	static make_polygon(button, polyXYXYXY) {
		button.polyXYXYXY = polyXYXYXY
		button.draw_background = function (screen) {
			MM.drawPolygon(screen, this.polyXYXYXY, { ...this, color: this.draw_color })
		}
		button.draw_outline = function () { }
		button.collidepoint = function (x, y) {
			return MM.collidePolygon(x, y, this.polyXYXYXY)
		}
		button.move = function (dx, dy) {
			this.polyXYXYXY.forEach((_, i, a) => {
				a[i] += i % 2 ? dy : dx
			})
			this.x += dx
			this.y += dy
		}
		return button
	}
	/** @param {Button} button @param {number[]} polyXYXYXY @returns {Button & {polyXYXYXY: number[]}} */
	static make_rhombus(button) {
		return Button.make_polygon(button, MM.rectToRhombus(button))
	}
	/** 
	 * @param {Button} button @param {number[]} polyXYXYXY 
	 * @returns {Button & {polyXYXYXY: number[], legs: number, innerSize:number, outerSize:number}} */
	static make_polyStar(button) {
		button.recomputePolyXYXYXY = function () {
			this.polyXYXYXY = MM.polyStar(this.x, this.y, this.outerSize,
				this)
		}
		button.legs = 5
		MM.monkeyPatchPrivate(button, "legs", { on_change: button.recomputePolyXYXYXY.bind(button) })
		button.outerSize = button.width
		MM.monkeyPatchPrivate(button, "outerSize", { on_change: button.recomputePolyXYXYXY.bind(button) })
		button.innerSize = button.width * 0.35
		button.width = 0
		button.height = 0
		MM.monkeyPatchPrivate(button, "innerSize", { on_change: button.recomputePolyXYXYXY.bind(button) })
		button.recomputePolyXYXYXY()
		Button.make_polygon(button, button.polyXYXYXY)
		return button
	}

	/** @param {Button} button @returns {Button & {collidepoint: Function}} */
	static make_circle(button) {
		button.draw_background = function (screen) {
			MM.drawCircle(screen, this.centerX, this.centerY, this.width, {
				color: this.color, outline: this.outline, outline_color: this.outline_color, opacity: this.opacity
			})
		}
		button.draw_outline = function () { }
		button.collidepoint = function (x, y) {
			return MM.dist(x, y, this.centerX, this.centerY) < this.width
		}
		return button
	}

	/** @param {Button} button @returns {Button & {collidepoint: Function}} */
	static make_circle_centered(button) {
		button.draw_background = function (screen) {
			MM.drawCircle(screen, this.x, this.y, this.width, {
				color: this.color, outline: this.outline, outline_color: this.outline_color, opacity: this.opacity
			})
		}
		button.draw_outline = function () { }
		button.collidepoint = function (x, y) {
			return MM.dist(x, y, this.x, this.y) < this.width
		}
		return button
	}


	/** @param {Button} button @returns {Button & {radius: number}} */
	static make_roundedRect(button) {
		button.radius ??= Math.min(button.width, button.height) / 3
		button.draw_background = function (screen) {
			MM.drawRoundedRect(screen, this.x, this.y, this.width, this.height, this.radius, {
				color:
					this.just_entered && this.hover_color ? this.hover_color : this.color,
				outline: this.outline, outline_color: this.outline_color, opacity: this.opacity
			})
		}
		button.draw_outline = function () { }
		//leave collidepoint, whatevs
		return button
	}

	/** @param {Button} button @param {customFont} customFontInstance @returns {Button} */
	static make_pixelFont(button, customFontInstance) {
		button.draw_text = function (screen) { customFontInstance.drawText(screen, this.txt, this, { ...this }) }
		return button
	}


	/** @param {Button} button @param {string} [texInitial] @param {number} [imgScale=0] @returns {Button & {latex: LatexManager, setTex: Function}} */
	static make_latex(button, texInitial, imgScale = 0) {
		button.latex = new LatexManager(texInitial)
		button.img = button.latex.img
		button.imgScale = imgScale
		/*Object.defineProperty(button, "tex", {
			get() { return button.latex.tex },
			set(v) { button.latex.tex = v }
		})*/
		button.setTex = function (str) { this.latex.tex = str }
		return button
	}
	/** @template {Button} T @param {T} button @param {Button|Button[]} [others] @returns {T & {_x: number, _y: number, anchor_list: Button[], on_xchange: Function, on_ychange: Function}} */
	static make_anchor(button, others) {
		others ??= []
		if (!Array.isArray(others)) others = [others]
		button._x = button.x
		button._y = button.y
		button.anchor_list = others
		button.on_xchange = null
		button.on_ychange = null
		Object.defineProperties(button,
			{
				x: {
					get() { return this._x },
					set(v) {
						if (this._x === v) return
						const dX = v - this._x
						this.on_xchange?.(v, this._x)
						this.anchor_list.forEach(oth => oth.x += dX)
						this._x = v
					}
				},
				y: {
					get() { return this._y },
					set(v) {
						if (this._y === v) return
						const dY = v - this._y
						this.on_ychange?.(v, this._y)
						this.anchor_list.forEach(oth => oth.y += dY)
						this._y = v
					}
				},

			}
		)
		return button
	}
	/**@param {Button} button @param {Game|GameCoreLayerCore} addToGame   */
	static make_stretchable(button,
		{ make_draggable = true,
			addToGame, layer } = {}
	) {
		addToGame ??= game
		const four = button.cornerRectsOnVertex().map(x => new Button(x))

		const adjustLeft = x => {
			button.width = button.right - x
			button.leftat(x)
		}
		const adjustTop = y => {
			button.height = button.bottom - y
			button.topat(y)
		}
		const adjustRight = x => button.rightstretchat(x)
		const adjustBottom = y => button.bottomstretchat(y)
		const reattach = () => {
			// button.untangle()
			Rect.packArray(four, button.cornerRectsOnVertex())
		}

		four[0].on_drag = ({ x, y }) => {
			const dx = x - four[0].last_held.x
			const dy = y - four[0].last_held.y
			four[0].move(dx, dy)
			adjustLeft(four[0].cx)
			adjustTop(four[0].cy)
			reattach()
		}
		four[1].on_drag = ({ x, y }) => {
			const dx = x - four[1].last_held.x
			const dy = y - four[1].last_held.y
			four[1].move(dx, dy)
			adjustRight(four[1].cx)
			adjustTop(four[1].cy)
			reattach()
		}
		four[2].on_drag = ({ x, y }) => {
			const dx = x - four[2].last_held.x
			const dy = y - four[2].last_held.y
			four[2].move(dx, dy)
			adjustRight(four[2].cx)
			adjustBottom(four[2].cy)
			reattach()
		}
		four[3].on_drag = ({ x, y }) => {
			const dx = x - four[3].last_held.x
			const dy = y - four[3].last_held.y
			four[3].move(dx, dy)
			adjustLeft(four[3].cx)
			adjustBottom(four[3].cy)
			reattach()
		}
		four.forEach(x => {
			x._drag_force_within = true
			x.isBlocking = true
		})
		if (addToGame) addToGame.add_drawable(four, layer ?? 7)
		button.four = four
		if (make_draggable)
			Button.make_drag_others(button, four)

	}




	activate() {
		this.visible = true
		this.interactable = true
	}
	deactivate() {
		this.visible = false
		this.interactable = false
	}
	/**@param {Boolean} bool  */
	set activeState(bool) {
		bool ? this.activate() : this.deactivate()
	}

	toggleActive() {
		this.visible ? this.deactivate() : this.activate()
	}



}
//#endregion
//#region Inspector
class Inspector extends Button {
	/**
	 * @param {Button} button 
	 * @param {Game} game 
	 */
	constructor(button, game) {
		button ??= new Button({
			width: 850,
			height: 120,
			color: "moccasin",
			outline: 3,
			fontSize: 30,
		})
		super(button)
		game ??= game //hacky
		this.game = game
		this.game.add_drawable(this, 9)
		this.children = new Set()
		this._subjects = new Set()
		this.hoverStartTime = performance.now()
		this.HOVER_AFTER_TIME = 0 //can set to larger to demand to wait
	}
	activate(child) {
		this._subjects.add(child)
		this.hoverStartTime = performance.now()
	}
	deactivate(child) {
		this._subjects.delete(child)
	}
	get subject() { //first blocking, or first added. iffy, but it will do.
		const subjects = [...this._subjects]
		return subjects.find(x => x.isBlocking) || subjects[0]
	}
	update() {
		if (
			this.subject
		) {
			this.visible = true
			const { x, y } = this.game.mouser.pos
			this.topat(y + 15)
			this.rightat(x - 10)
			this.fitWithinAnother(this.game.rect)
			if (this.collidepoint(x, y)) {
				this.bottomat(y - 15)
				this.fitWithinAnother(this.game.rect)
			}
			this.txt = this.subject.hoverText
		} else {
			this.visible = false
		}
	}

	addChild(child, text) {
		child.on_enter = () => this.activate(child)
		child.on_leave = () => this.deactivate(child)
		child.hoverText ??= text ?? child.txt
		this.children.add(child)
	}
	removeChild(children) {
		[].concat(children).forEach(child => {
			//child.on_enter = null
			child.on_leave = null
			child.hoverText = undefined
			this.deactivate(child)
			this.children.delete(child)
		})
	}
	reset() {
		this._subjects.clear()
		this.children.clear()
	}
}
//#endregion



//#region InspectorBetter
class InspectorBetter {
	constructor(gameToInspect = game, { layer = 8 }) {
		// this.children = new WeakMap() //I'm kinda stupid
		this.gameToInspect = gameToInspect
		this.inspectBox = new Button({
			width: 850,
			height: 120,
			color: "moccasin",
			outline: 3,
			fontSize: 30,
			check: null, //not interactable
		})
		this.gameToInspect.add_drawable(this.inspectBox, layer)
	}
	/**
	 * @param {Clickable} clickable 
	 * @param {string} str 
	 */
	addChild(clickable, str) {
		// const parent = this
		// this.children.set(clickable, str)
		const inspectBox = this.inspectBox
		const rect = this.gameToInspect.rect
		clickable.on_hover = pos => {
			// if (!pos) return //should be redundant
			const { x, y } = pos
			inspectBox.topat(y + 15)
			inspectBox.rightat(x - 10)
			inspectBox.fitWithinAnother(rect)
			if (inspectBox.collidepoint(x, y)) {
				inspectBox.bottomat(y - 15)
				inspectBox.fitWithinAnother(rect)
			}
			inspectBox.txt = str
		}
		clickable.on_leave = () => this.inspectBox.deactivate()
	}
	removeChild(clickable) {
		// if (!this.children.has(clickable)) return
		// this.children.delete(clickable)
		clickable.on_hover = null
		clickable.on_leave = null
	}
}

//#endregion

//#region MouseHelper
class MouseHelper extends Button {
	constructor(execute = true) {
		super({ width: 50, height: 50, fontSize: 36 })
		this.update = (dt) => this.centeratV(game.mouser.pos)
		if (execute) {
			game.add_drawable(this)
		}
	}
}
//#endregion

//#region Malleable
class Malleable {
	constructor(...comps) {
		/**@type {Button[]} */
		this.components = [...comps]
		this.visible = true
		this.interactable = true
		this.isBlocking = true
	}
	check(checkParamsObj) {
		if (!this.interactable) return false
		let { x, y, clicked, released, held, wheel } = checkParamsObj
		let blocked = false
		for (let i = this.components.length - 1; i >= 0; i--) {
			const child = this.components[i]
			if (!child) continue; // skip if removed
			if (child.check?.({ x, y, clicked, released, held, wheel }) && child.isBlocking) {
				blocked = true
				clicked = false
				released = false
				held = false
			}
		}
		return blocked
	}

	update(dt) {
		for (let c of this.components) {
			c.update?.(dt)
		}
	}

	draw(screen) {
		if (!this.visible) return
		for (let c of this.components) {
			c.draw?.(screen)
		}
	}

	//array-like:
	forEach(...args) { return this.components.forEach(...args) }
	map(...args) { return this.components.map(...args) }
	filter(...args) { return this.components.filter(...args) }
	push(...args) { return this.components.push(...args) }
	find(...args) { return this.components.find(...args) }
	findIndex(...args) { return this.components.findIndex(...args) }
	indexOf(...args) { return this.components.indexOf(...args) }
	some(...args) { return this.components.some(...args) }
	includes(...args) { return this.components.includes(...args) }
	every(...args) { return this.components.every(...args) }
	reduce(...args) { return this.components.reduce(...args) }
	reduceRight(...args) { return this.components.reduceRight(...args) }
	slice(...args) { return this.components.slice(...args) }
	splice(...args) { return this.components.splice(...args) }
	sort(...args) { return this.components.sort(...args) }
	reverse(...args) { return this.components.reverse(...args) }
	append(...args) { this.components.push(...args); return this.components; }
	get length() { return this.components.length }
	set length(v) { this.components.length = v }
	[Symbol.iterator]() { return this.components[Symbol.iterator](); }


	// activate() { this.components.forEach(x => x.activate?.()) }
	// deactivate() { this.components.forEach(x => x.deactivate?.()) }
	// /**@param {Boolean} bool*/
	// set activeState(bool) { this.components.forEach(x => x.activeState = bool) }
	activate() { this.visible = this.interactable = true }
	deactivate() { this.visible = this.interactable = false }
	// /**@param {Boolean} bool*/
	set activeState(bool) { this.visible = this.interactable = bool }
	toggleActive() { this.visible = this.interactable = !this.visible }
	destroy() {
		game?.remove_drawable(this)
	}

}
//#endregion

//#region Plot
class Plot {
	constructor(func, rect) {
		// explicit defaults (kept comments as they are)
		this.minX = 0
		this.maxX = 10
		this.minY = -5
		this.maxY = 5
		this.fixedRatio = false // to be implemented
		this.color = "black"
		this.width = 2
		this.show_axes = true
		this.axes_color = "plum"//"deeppink",//"fuchsia",
		this.axes_width = 3
		this.show_axes_labels = true
		this.axes_labels_font = "24px mySerif"
		this.show_dotting = true
		this.dottingDistance = [1, 1]
		this.show_grid = true
		this.grid_width = 1
		this.grid_color = "lightgray"
		this.show_border_values = true
		this.show_border_values_font = "12px mySerif"
		this.show_border_values_dp = 2
		this.highlightedPoints = [] //
		this.label_highlighted = true
		this.label_highlighted_font = "24px mySerif"
		/**@type {Array<{func: Function, color: string, highlightedPoints: Array}>} */
		this.pltMore = [] //{func, color, highlightedPoints}
		this.overrideBoundaryCheck = true
		this.func = func
		this.rect = rect
		this.density = rect.width * 2
		this.plotCanvas = document.createElement("canvas")
		this.plotCanvas.width = rect.width
		this.plotCanvas.height = rect.height
		this.plotScreen = this.plotCanvas.getContext("2d")
		this.plotRect = new Rect(0, 0, rect.width, rect.height)
	}

	draw(screen) {
		if (!this.visible) return
		MM.plot(this.plotScreen, this.func, this.minX, this.maxX, this.minY, this.maxY, this.plotRect,
			{ ...this })
		this.highlightedPoints.forEach(p => this.highlightPoint(p))
		this.pltMore?.forEach((item, index) => {
			if (item?.func) {
				MM.plot(this.plotScreen, item.func, this.minX, this.maxX, this.minY, this.maxY, this.plotRect,
					{
						...item,
						show_dotting: false, show_axes_labels: false,
						show_axes: false, show_grid: false,
						show_border_values: false,
					}
				)
			}
			item?.highlightedPoints?.forEach(p => this.highlightPoint(p, item.color, index)
			)

		})
		screen.drawImage(this.plotCanvas, this.rect.x, this.rect.y)
		this.plotScreen.clearRect(0, 0, this.plotCanvas.width, this.plotCanvas.height)
		if (this.show_border_values) {
			const { maxX, maxY, minX, minY } = this
			screen.fillStyle = "black"
			screen.font = this.show_border_values_font
			screen.textAlign = "center"
			screen.textBaseline = "top"
			screen.fillText(maxY.toFixed(this.show_border_values_dp), this.rect.centerX, this.rect.top)
			screen.textBaseline = "bottom"
			screen.fillText(minY.toFixed(this.show_border_values_dp), this.rect.centerX, this.rect.bottom)
			screen.textBaseline = "middle"
			screen.textAlign = "left"
			screen.fillText(minX.toFixed(this.show_border_values_dp), this.rect.left, this.rect.centerY)
			screen.textAlign = "right"
			screen.fillText(maxX.toFixed(this.show_border_values_dp), this.rect.right, this.rect.centerY)
		}
	}

	highlightPoint(p, color, label_highlighted) {
		let { x, y } = this.coordToPlotScreenInternalPos(...p)
		MM.drawCircle(this.plotScreen, x, y, this.highlightPointSize, { color: color ?? this.color })
		label_highlighted ??= this.label_highlighted
		if (label_highlighted) {
			const label = this.highlightPointLabelFunction(p[0], p[1])
			this.plotScreen.font = this.label_highlighted_font
			this.plotScreen.fillText(label, this.highlightPointOffsetXFunction(x), this.highlightPointOffsetYFunction(y))
		}
	}
	visible = true
	activate() { this.visible = true; this.controlButton && (this.controlButton.visible = true); }
	deactivate() { this.visible = false; this.controlButton && (this.controlButton.visible = false); }

	highlightPointSize = 10
	highlightPointOffsetXFunction(x) { return x - 40 }
	highlightPointOffsetYFunction(y) { return y + ((y > this.rect.height / 2) * 2 - 1) * 40 }
	highlightPointLabelFunction(x, y) { //values
		return `(${Number(x.toFixed(this.show_border_values_dp))}, ${Number(y.toFixed(this.show_border_values_dp))})`
	}
	fixAxes() {
		if (this.fixedRatio) {
			const widthDensity = (this.maxX - this.minX) / this.rect.width
			const heightDensity = (this.maxX - this.minX) / this.rect.width
			//TODO, this is kinda finnicky and probably pointless
		}
	}

	zoomX(factor) {
		this.minX /= factor
		this.maxX /= factor
		return this
	}
	zoomY(factor) {
		this.minY /= factor
		this.maxY /= factor
		return this
	}

	pointerPosToCoord(pos) {
		let { x, y } = pos
		x -= this.rect.x
		y -= this.rect.y
		x /= this.rect.width
		y /= this.rect.height
		y = 1 - y
		const { minX, maxX, minY, maxY } = this
		x = x * (maxX - minX) + minX
		y = y * (maxY - minY) + minY
		return { x: x, y: y }
	}

	coordToScreenPos(x, y) {
		const rect = this.rect
		const { minX, maxX, minY, maxY } = this
		const drawX = (x - minX) / (maxX - minX) * rect.width + rect.x
		const drawY = (1 - (y - minY) / (maxY - minY)) * rect.height + rect.y
		return { x: drawX, y: drawY }
	}

	coordToPlotScreenInternalPos(x, y) {
		const rect = this.rect
		const { minX, maxX, minY, maxY } = this
		const drawX = (x - minX) / (maxX - minX) * rect.width
		const drawY = (1 - (y - minY) / (maxY - minY)) * rect.height
		return { x: drawX, y: drawY }
	}

	zoomAtPointer(factor, pos) {
		let { x, y } = this.pointerPosToCoord(pos)
		this.translateX(-x)
		this.translateY(-y)
		this.zoomX(factor)
		this.zoomY(factor)
		this.translateX(x)
		this.translateY(y)
		return this
	}

	zoomAtCenter(factor) {
		return this.zoomAtPointer(factor, { x: this.rect.centerX, y: this.rect.centerY })
	}

	translateX(u) {
		this.minX += u
		this.maxX += u
		return this
	}

	translateY(w) {
		this.minY += w
		this.maxY += w
		return this
	}

	translate({ x, y }) {
		this.translateX(x)
		this.translateY(y)
		return this
	}
	/**@param {Array<number>} xs  @param {Array<number>} ys */
	reorient(xs, ys, zoomFactor = 0.6) {
		this.minX = Math.min(this.minX, ...xs)
		this.maxX = Math.max(this.maxX, ...xs)
		this.minY = Math.min(this.minY, ...ys)
		this.maxY = Math.max(this.maxY, ...ys)
		this.zoomAtCenter(zoomFactor)
	}

	matchAxesScaling() {
		let xDensity = (this.maxX - this.minX) / this.rect.width
		let yDensity = (this.maxY - this.minY) / this.rect.height
		this.translateX(-(this.maxX - this.minX) / 2)
		this.translateY(-(this.maxY - this.minY) / 2)
		if (xDensity < yDensity) {
			this.zoomX(xDensity / yDensity)
		} else {
			this.zoomY(yDensity / xDensity)
		}
		this.translateX((this.maxX - this.minX) / 2)
		this.translateY((this.maxY - this.minY) / 2)
	}




	addControls(mouser, button) {
		button ??= this.rect
		if (!(button instanceof Button)) { throw "controls can only be added to a button" }
		const plot = this
		button.on_drag = function (pos) {
			plot.translateX((this.last_held.x - pos.x) * (plot.maxX - plot.minX) / this.width)
			plot.translateY(-(this.last_held.y - pos.y) * (plot.maxY - plot.minY) / this.height)
		}
		button.on_wheel = function (wheel, pos) {
			const factor = wheel < 0 ? 1.1 : 1 / (1.1)
			plot.zoomAtPointer(factor, pos)
		}
		this.controlButton = button
	}

	/*resize(width, height) {//does not work
		this.plotRect.width = this.plotCanvas.width = this.rect.width = width
		this.plotRect.height = this.plotCanvas.height = this.rect.height = height
	}
	reposition(x, y) {//does not work
		this.plotRect.x  = this.rect.x = x
		this.plotRect.y  = this.rect.y = y

	}*/
}
//#endregion

//#region Field
//Is a prerequisite for InputBoard.
class Field extends Button {
	constructor(button = {}, { isATerm = false, isACoefficient = false, defaultValue = 0 } = {}) {
		super({ ...button })
		this.isATerm = isATerm
		this.isACoefficient = isACoefficient
		this.defaultValue = defaultValue
		this.untouched = true
		this.color = "lightgray"
		this.transparent = false
		this.outline = 0
		this.selected_color = "lightblue"
		this.hover_color = "purple"

		this.allowFraction = true
		this.allowNegative = true

		this.reset()

	}
	reset() {
		this.numerator = 0
		this.denominator = ""
		this.fraction = false
		this.negative = false
		this.untouched = true
		this.txtRefresh()
		this.untouched = true
	}

	txtRefresh() {
		let valText = this.fraction ? `${this.numerator}/${this.denominator == 0 ? "" : this.denominator}` : this.numerator
		if (this.numerator == 0) {
			if (this.isACoefficient) { valText = this.negative ? "-" : "" }
			else if (this.isATerm) { valText = this.untouched ? "" : 0 }
			else { valText = this.untouched ? "" : valText }
		}
		else {
			if (this.isACoefficient) { valText = `${this.negative ? "-" : ""}${valText}` }
			else if (this.isATerm) { valText = `${this.negative ? "-" : "+"}${valText}` }
			else { valText = `${this.negative ? "-" : ""}${valText}` }
		}

		this.txt = valText
	}

	getValue() {
		if (this.numerator == 0) { return this.negative ? -1 * this.defaultValue : this.defaultValue }
		return (this.fraction ? this.numerator / this.denominator : this.numerator) * (this.negative ? -1 : 1)
	}


}
//#endregion
//#region InputBoard
//Requires Field.
class InputBoard {
	/**
	 * @param {Rect} inputBackground 
	 * @param {Array<Field>} fields
	*/
	constructor(inputBackground, fields, { animationTime = 500 } = {}) {
		if (!fields || fields.length == 0) {
			throw "At least one field must be declared."
		}
		this.redefineFields(fields)
		this.animationTime = animationTime
		this.inputButtons = this.createButtonsBoard(inputBackground)
		this.on_reset = null
		this.on_delete = null
		this.on_number = null //(i) => {}
		this.on_plus = null
		this.on_minus = null
		this.on_divide = null

	}


	createButtonsBoard(inputBackground) {
		const inputButtons = inputBackground.copy.
			splitRow(1, 6)[1].
			stretch(.55, .7).
			move(-50, 0).
			splitGrid(5, 3).
			flat().map(x => x.deflate(10, 10)).
			map(Button.fromRect)

		const inputButtonsNumbers = [...inputButtons.slice(0, 9), inputButtons[10]]
		inputButtonsNumbers.forEach((x, i) => {
			x.txt = i + 1
			x.on_click = () => {
				this.addValueToField(x.txt)
				if (this.animationTime) { GameEffects.sendFancy(x, this.currentField, this.animationTime) }
				this.on_number?.(i + 1)
			}
		})
		inputButtons.forEach(x => {
			x.fontSize = 48
			x.color = "lightblue"
		})
		inputButtons[10].txt = 0
		inputButtons[10].on_click = () => {
			this.addValueToField(0)
			if (this.animationTime) { GameEffects.sendFancy(inputButtons[10], this.currentField, this.animationTime) }
			this.on_number?.(0)
		}
		inputButtons[9].txt = "+"
		inputButtons[9].on_click = () => {
			this.currentField.negative = false
			this.currentField.txtRefresh()
			if (this.animationTime) { GameEffects.sendFancy(inputButtons[9], this.currentField, this.animationTime) }
			this.on_plus?.()
		}
		inputButtons[11].txt = "-"
		inputButtons[11].on_click = () => {
			this.currentField.negative = this.currentField.allowNegative
			this.currentField.txtRefresh()
			if (this.animationTime) { GameEffects.sendFancy(inputButtons[11], this.currentField, this.animationTime) }
			this.on_minus?.()
		}
		inputButtons[13].txt = "/"
		inputButtons[13].on_click = () => {
			if (this.currentField.numerator != 0) {
				this.currentField.fraction = this.currentField.allowFraction
				this.currentField.txtRefresh()
			}
			if (this.animationTime) { GameEffects.sendFancy(inputButtons[13], this.currentField, this.animationTime) }
			this.on_divide?.()
		}
		inputButtons[12].txt = "Reset"
		inputButtons[12].fontSize = 30
		const resetButtonFunction = () => {
			this.fields.forEach(x => {
				x.reset()
				if (this.animationTime) {
					GameEffects.sendFancy(inputButtons[12], x, this.animationTime)
				}
			})
		}
		inputButtons[12].on_click = () => {
			resetButtonFunction()
			this.on_reset?.()
		}
		inputButtons[14].txt = "Delete"
		inputButtons[14].fontSize = 30
		inputButtons[14].on_click = () => {
			let curr = this.currentField
			curr.txtRefresh()
			let v = String(curr.txt)
			if (v.length <= 1 || (v[0] == "+" && v.length == 2)) {
				curr.reset()
			} else {
				if (curr.fraction) {
					if (curr.denominator == "") {
						curr.fraction = false
					} else {
						const str = String(curr.denominator)
						curr.denominator = Number(str.substring(0, str.length - 1))
					}
				} else {
					const str = String(curr.numerator)
					curr.numerator = Number(str.substring(0, str.length - 1))
				}
			}
			curr.txtRefresh()
			if (this.animationTime) { GameEffects.sendFancy(inputButtons[14], this.currentField, this.animationTime) }
			this.on_delete?.()
		}
		return inputButtons
	}

	getButtonsDict() {
		const inputButtons = this.inputButtons
		return {
			0: inputButtons[10],
			1: inputButtons[0],
			2: inputButtons[1],
			3: inputButtons[2],
			4: inputButtons[3],
			5: inputButtons[4],
			6: inputButtons[5],
			7: inputButtons[6],
			8: inputButtons[7],
			9: inputButtons[8],
			"+": inputButtons[9],
			"-": inputButtons[11],
			"/": inputButtons[13],
			"Delete": inputButtons[14],
			"Reset": inputButtons[12]
		}
	}

	/**@param {Array<Field>} fields  */
	redefineFields(fields) {
		if (!fields || fields.length == 0) { throw "At least one field must be provided" }
		fields.forEach((f, i) => {
			if (!(f instanceof Field)) { throw "The given object if not a field." }
			f.on_click = () => { this.currentField = f }
			f.txtRefresh()
		})
		this.fields = fields
		this.focusField(0)
		const radio_group = Button.make_radio(fields, true)
		return radio_group
	}

	addnum(oldVal, addVal) {
		if (oldVal == 0 && addVal == 0) { return 0 }
		return Number(String(oldVal) + String(addVal))
	}

	addValueToField(value) {
		const curr = this.currentField
		if (curr.fraction) {
			curr.denominator = this.addnum(curr.denominator, value)
		} else {
			curr.numerator = this.addnum(curr.numerator, value)
		}
		curr.untouched = false
		curr.txtRefresh()
	}

	freezeFields() {
		this.fields.forEach(x => {
			x.interactable = false
			x.selected = false
		})

	}

	unfreezeFields() {
		this.fields.forEach(x => x.interactable = true)
		this.fields[0].on_click()
	}

	get currentFieldIndex() {
		const index = this.fields.findIndex(x => x == this.currentField)
		if (index == -1) { throw "Requested field cannot be found" }
		return index
	}

	/**@param {number} index  */
	focusField(index) {
		this.currentField = this.fields[index]
		this.currentField.on_click?.()
	}

	nextField() {
		this.focusField((this.currentFieldIndex + 1) % this.fields.length)
	}

	previousField() {
		this.focusField((this.currentFieldIndex - 1 + this.fields.length) % this.fields.length)
	}
}
//#endregion


//#region Panel
const Panel = Malleable
//#endregion








//#region Slider
class Slider extends Panel {
	leftX = 100
	leftY = 100
	rightX = 500
	rightY = 100
	min = 0
	max = 1
	_value = 0
	integer = false
	lineSettings = { color: "black", width: 10 }
	/**@param {?Button} button will be the new movingButton*/
	constructor(button) {
		super()
		const lineDrawable = {
			draw: (ctx) => {
				MM.drawLine(ctx, this.leftX, this.leftY, this.rightX, this.rightY,
					this.lineSettings
				)
			}
		}
		this.components.push(lineDrawable)
		this.assignMovingButton(button ?? new Button({ width: 50, height: 50 }))
	}
	set value(val) {
		val = MM.clamp(this.integer ? Math.round(val) : val, this.min, this.max)
		this._value = val
		const t = (val - this.min) / (this.max - this.min)
		const x = this.leftX + t * (this.rightX - this.leftX)
		const y = this.leftY + t * (this.rightY - this.leftY)
		this.movingButton.centerat(x, y)
	}
	get value() {
		return this._value
	}
	setValue(val, alsoClamp = false) {
		this.value = val
		const possiblyClamped = alsoClamp ? this.value : val
		this.on_value_change?.(possiblyClamped)
		this.on_value_end?.(possiblyClamped)
	}
	on_value_change = null
	on_value_end = null
	/**@param {Button} movingButton  */
	assignMovingButton(movingButton) {
		if (this.movingButton) {
			this.movingButton.eraseClickables()
			this.components.splice(this.components.indexOf(this.movingButton), 1)
			this.movingButton = null
		}
		movingButton._drag_force_within = true
		movingButton.on_drag = (pos) => {
			const { x, y, t } = MM.closestPointOnSegment(pos.x, pos.y, this.leftX, this.leftY, this.rightX, this.rightY)
			movingButton.centerat(x, y)
			let val = this.min + t * (this.max - this.min)
			if (this.integer) val = Math.floor(val)
			val = MM.clamp(val, this.min, this.max)
			this.integer ? (this.value = val) : this._value = val
			this.on_value_change?.(this._value)
		}
		movingButton.on_release = (pos) => {
			this.on_value_end?.(this._value)
		}
		this.movingButton = movingButton
		this.components.push(movingButton)
		movingButton.isBlocking = true
		this.value = this.min
		return this
	}
	/**
	 * @param {[min:number,max:number,integer:?boolean][]} minMaxArray
	 * @param {Rect} backgroundRect
	 * @param {Button} moreButtonSettings - for the new moving button
	 * @returns {{panel: Malleable, sliders: Slider[], labels: Button[]}}
	 */
	static createManySlidersFromObject(props = {}, minMaxArray, backgroundRect,
		{ moreButtonSettings = {} } = {}) {
		const button = new Button({ width: 40, height: 60, ...moreButtonSettings })
		const sliders = []
		const labels = []
		Object.entries(props).forEach(([key, val], i, a) => {
			const s = new Slider(button.copy)
			s.leftX = backgroundRect.left + button.width
			s.rightX = backgroundRect.right - button.width
			s.leftY = s.rightY = backgroundRect.y + ((i + .5) / a.length) * backgroundRect.height
			s.min = minMaxArray[i][0]
			s.max = minMaxArray[i][1]
			s.integer = !!minMaxArray[i][2]

			const l = Button.fromRectShallow(backgroundRect, { transparent: true })
			l.height = backgroundRect.height / a.length / 2 - button.height / 2
			l.textSettings.textBaseline = "top"
			l.topat(i / a.length * backgroundRect.height + backgroundRect.y)
			l.dynamicText = () => `${key} = ${props[key]}`
			labels.push(l)
			s.value = val
			s.on_value_change = v => props[key] = v
			sliders.push(s)
		})
		const panel = new Malleable(...sliders, ...labels)
		return { panel, sliders, labels }
	}


}
//#endregion


//#region FeedBasic
class FeedBasic {
	/**@type {Map<string, Button & {close:Function}>} */
	buttons = new Map()
	/**
	 * @param {Rect} bgRect 
	 * @param {Button} [moreButtonSettings={}] 
	 * @param {boolean} [alsoResize=false] 
	 */
	constructor(bgRect, moreButtonSettings = {}, alsoResize = false) {
		this.bgRect = bgRect
		this.moreButtonSettings = moreButtonSettings
		this.alsoResize = alsoResize
	}
	rearrange() {
		if (!this.buttons.size) return
		const arr = Array.from(this.buttons.values())
		Rect.packCol(arr, this.bgRect, 20, "t", this.alsoResize)
		if (arr.at(-1).bottom > this.bgRect.bottom)
			Rect.packCol(arr, this.bgRect, "justify", "t", this.alsoResize)
	}
	add(txt, { timeout, color } = {}) {
		const already = this.buttons.get(txt)
		if (already) return already
		const b = Object.assign(new Button(), this.moreButtonSettings)
		b.close = () => this.delete(txt)
		color && (b.color = color)
		b.txt = txt
		this.buttons.set(txt, b)
		this.rearrange()
		timeout && Number.isFinite(timeout) && setTimeout(() => this.delete(txt), timeout)
		return b
	}
	delete(txt) {
		if (!this.buttons.has(txt)) return
		this.buttons.delete(txt)
		this.rearrange()
	}
	clear() {
		this.buttons.clear()
		this.rearrange()
	}

	draw(ctx) {
		for (const b of this.buttons.values())
			b.draw(ctx)
	}

}
//#endregion

//#region Feed
class Feed extends Malleable {
	/**
	 * @type {Map<any, Button & {close:Function,timeout:number,feedTag:any}>} 
	 * Based on button.feedTag
	*/
	buttons = new Map()
	isBlocking = true
	/**
	 * @param {Rect} bgRect 
	 * @param {Button} [moreButtonSettings={}] 
	 * @param {boolean} [alsoResize=false] 
	 */
	constructor(bgRect, moreButtonSettings = {}, alsoResize = false) {
		super()
		this.bgRect = bgRect
		this.moreButtonSettings = moreButtonSettings
		this.alsoResize = alsoResize
	}
	rearrange() {
		if (!this.buttons.size) return
		const arr = Array.from(this.buttons.values())
		Rect.packCol(arr, this.bgRect, 20, "t", this.alsoResize)
		if (arr.at(-1).bottom > this.bgRect.bottom)
			Rect.packCol(arr, this.bgRect, "justify", "t", this.alsoResize)
	}
	/**
	* @param {string} feedTag  
	* @param {{timeout?:number, color?:string}} [options] 
	*/
	add(feedTag, { timeout, color } = {}) {
		const already = this.buttons.get(feedTag)
		if (already) return this._createOrRefreshTimeout(feedTag, already, timeout)
		const b = Object.assign(new Button(), this.moreButtonSettings)
		b.close = () => this.delete(feedTag)
		color && (b.color = color)
		if (typeof feedTag === "string") b.txt = feedTag
		b.feedTag = feedTag
		this.buttons.set(feedTag, b)
		this.rearrange()
		this._createOrRefreshTimeout(feedTag, b, timeout)
		return b
	}
	_createOrRefreshTimeout(feedTag, b, timeout) {
		b.timeout && clearTimeout(b.timeout)
		if (timeout && Number.isFinite(timeout))
			b.timeout = setTimeout(() => this.delete(feedTag), timeout)
		return b
	}
	delete(feedTag) {
		const b = this.buttons.get(feedTag)
		if (!b) return
		this.buttons.delete(feedTag)
		clearTimeout(b.timeout)
		this.rearrange()
	}
	has(feedTag) {
		return this.buttons.has(feedTag)
	}
	clear() {
		for (const b of this.buttons.values()) clearTimeout(b.timeout)
		this.buttons.clear()
		this.rearrange()
	}
	get components() {
		return Array.from(this.buttons.values())
	}
	set components(v) {
		//does sweet nothing, as it should.
	}
}
//#endregion



//#region CalculatorButtons
class CalculatorButtons extends Malleable {
	/**
	 * @param {Rect} bg 
	 * @param {function(number): Promise<{correct:boolean,reason:?string}>} verifyAnswer
	*/
	constructor(backgroundRect, verifyAnswer = null, { scaleFactor = .95, backgroundButton = null } = {}) {
		super()
		const bg = this.bg = backgroundButton ?? (Button.fromRectShallow(backgroundRect || game.rect))
		this.push(bg)
		bg.visible = false
		bg.transparent = true
		bg.outline = 0
		verifyAnswer && (this.verifyAnswer = verifyAnswer)
		/**@type {Button[]} */
		const calculatorButtons =
			this.calculatorButtons =
			bg.splitGrid(6, 3).flat().slice(0, -2)
				.map(x => Button.fromRect(x, {
					fontSize: 40,
				}))
				.map(x => x.shrinkToSquare().stretch(scaleFactor, scaleFactor))
		/**@type {Button} */
		const ans = this.ans = calculatorButtons[calculatorButtons.length - 1]
		ans.rightstretchat(calculatorButtons[2].right)
		ans.txt = ""
		const sendFancy = (b) => GameEffects.sendFancy(b, ans, 500)
		calculatorButtons.forEach((x, i) => {
			if (i < 9) {
				x.txt = i + 1
				x.on_click = () => {
					ans.txt += "" + (i + 1); sendFancy(x)
				}
			} else if (i == 9) {
				x.txt = "+/-"
				x.on_click = () => {
					ans.txt = ans.txt?.[0] === "-" ? ans.txt.slice(1) : "-" + ans.txt; sendFancy(x)
				}
			}
			else if (i == 10) {
				x.txt = "0"
				x.on_click = () => {
					ans.txt += "" + "0"; sendFancy(x)
				}
			}
			else if (i == 11) {
				x.txt = "."
				x.on_click = () => {
					if (ans.txt === "") ans.txt = "0."
					else if (ans.txt === "-") ans.txt = "-0."
					else ans.txt = ans.txt.replace(".", "") + "."; sendFancy(x)
				}
			}
			else if (i == 13) {
				x.txt = "Del"
				x.on_click = () => {
					ans.txt = ""; sendFancy(x)
				}
			}
		})


		calculatorButtons.splice(-2, 1)
		/**@type {Button} */
		const submit = this.submit = calculatorButtons.at(-3)
		calculatorButtons.at(-2).rightat(calculatorButtons[2].right) //swap, nicer.
		submit.rightstretchat(calculatorButtons[1].right)
		submit.txt = "Submit"
		submit.on_release = () => {
			if (ans.txt === "" || ans.txt == null) return
			const guess = +ans.txt
			console.log(`submitting ${guess}`)
			if (!Number.isFinite(guess)) {
				ans.txt = ""
				return
			}
			ans.txt = ""
			submit.txt = "Waiting..."
			submit.interactable = false
			const cleanup = () => {
				submit.txt = "Submit"
				submit.interactable = true
			}

			this.verifyAnswerAsync(guess)
				.catch((err) => this.on_error(guess, err))
				.then((resp) => {
					if (resp?.correct === undefined) { this.on_faulty_response(guess, resp); return }
					this.on_response?.(resp)
					resp.correct ? this.on_correct?.() : this.on_incorrect?.(resp.reason)
				})
				.finally(cleanup)
		}
		this.push(...calculatorButtons)
		this.isBlocking = true
		this.forEach(x => x.isBlocking = true)

	}

	async verifyAnswerAsync(guess) {
		throw new Error("verifyAnswer was not defined.")
		return { correct: false, reason: "error" }
	}
	on_error(guess, err) {
		GameEffects.popup(
			`Failed to submit ${guess}. Please try again. ERROR CODE:\n${err}`,
			{ sizeFrac: [.8, .15], moreButtonSettings: { color: "red" }, floatTime: 10_000, close_on_release: true })
	}
	on_faulty_response(guess, resp) {
		GameEffects.popup(
			`Faulty response to your submission ${guess}. Please try again. BAD RESPONSE;\n${JSON.stringify(resp)}`,
			{ sizeFrac: [.8, .15], moreButtonSettings: { color: "red" }, floatTime: 10_000, close_on_release: true })

	}
	on_response(resp) {
		resp.correct; resp.reason;
	}
	on_correct() { }
	on_incorrect(reason) { }

}

//#endregion


//#region Table
class Table {
	/**@type {string[][]} @deprecated*/
	rows //bad idea?
	/**@type {string[][]} */
	columns
	/**@type {function(): string[][]} */
	columnsFunction
	/**@type {?number} */
	longestColumnLength = null
	/**@type {?Array<function(string):string>} */
	columns_textFormattingFns
	/**@type {string[][]} */ //must match data origin
	colors
	/**@type {string[][]} */ //must match data origin
	colors_font
	/**type {string[]} */
	colors_columns
	/**@type {string[]} */
	headers = []
	/**@type {string[]} */
	headers_colors = [] //works too
	padding = ""
	fontSize = 24
	heightRatio = 1.1
	cell_leftPadding = 4
	cell_topPadding = 4
	outline = 2
	outline_outer = 4
	/**@type {Rect} */
	backgroundRect = null
	font_font = "mySerif" //over monospace, reducing load load
	bottomAutoAdjust = true

	/**
	 * @param {Rect} backgroundRect 
	 * @param {string[][] | function():string[][]} columnsOrFn
	 */
	constructor(backgroundRect, columnsOrFn,
		// headers
		//	{ rows, columns } = {}
	) {
		this.backgroundRect = backgroundRect
		// this.rows = rows
		if (Array.isArray(columnsOrFn)) this.columns = columnsOrFn
		else if (typeof columnsOrFn === "function") {
			this.columnsFunction = columnsOrFn
			this.columns = columnsOrFn()
		}
		// this.headers = headers


		this.widthWeights = []
	}
	/**@param {RenderingContext} ctx  */
	draw(ctx) {
		if (!this.columns && !this.columnsFunction) return
		if (this.columnsFunction) this.columns = this.columnsFunction()
		ctx.textBaseline = "top"
		ctx.textAlign = "left"
		ctx.font = `${this.fontSize}px ${this.font_font}`
		const widthWeights = this.widthWeights
		const totalWeights = this.totalWeights
		const pieceWiseWidth = this.backgroundRect.width / totalWeights
		const longestColumnLength = this.getLongestColumnLength()

		const height = this.getHeightPerRow()
		const {
			// bottom,
			right } = this.backgroundRect
		const bottom = this.getBottom(height, longestColumnLength)

		let x = this.backgroundRect.x
		for (let i = 0; i < this.columns.length; i++) {
			let y = this.backgroundRect.y
			const currentWidth = pieceWiseWidth * widthWeights[i]
			for (let k = 0; k < longestColumnLength; k++) {
				//background
				const cellColor = this.colors?.[i]?.[k] || this.colors_columns?.[i]
				if (cellColor) {
					ctx.fillStyle = cellColor
					ctx.fillRect(x, y, currentWidth, height)
				}
				//text
				let txt = this.columns?.[i]?.[k]
				const formatter = this.columns_textFormattingFns?.[i]
				if (formatter) txt = formatter(txt, k)
				if (txt != null && txt !== "") {
					ctx.fillStyle = this.colors_font?.[i]?.[k] || "black"
					ctx.fillText(txt, x + this.cell_leftPadding, y + this.cell_topPadding)
				}
				if (this.outline && i !== 0) { //vertical lines, no leftmost
					ctx.lineWidth = this.outline
					ctx.strokeStyle = "black"
					ctx.beginPath()
					ctx.moveTo(x, y)
					ctx.lineTo(x, bottom)
					ctx.stroke()
				}
				y += height
			}
			x += currentWidth
		}

		//outline_inner
		if (this.outline) { //horizontal lines
			ctx.lineWidth = this.outline
			ctx.strokeStyle = "black"
			const x = this.backgroundRect.x
			let y = this.backgroundRect.y
			for (let j = 0; j < longestColumnLength; j++) {//also bottommost line
				y += height
				ctx.beginPath()
				ctx.moveTo(x, y)
				ctx.lineTo(right, y)
				ctx.stroke()
			}

		}
		//outline_outer
		if (this.outline_outer) {
			ctx.strokeStyle = "black"
			ctx.lineWidth = this.outline_outer
			ctx.strokeRect(this.backgroundRect.x, this.backgroundRect.y, this.backgroundRect.width,
				// this.backgroundRect.height
				bottom - this.backgroundRect.y
			)
		}

	}
	/**@type {number[]} */ ///////////////what a pain. but hey, that's what i get for not writing boilerplate
	_widthWeights = []
	totalWeights
	get widthWeights() {
		if (this._widthWeights.length < this.columns.length)
			this.widthWeights = this._widthWeights
		return this._widthWeights
	}
	set widthWeights(arr) {
		this._widthWeights = arr ?? []
		while (this._widthWeights.length < this.columns.length) this._widthWeights.push(1)
		this.totalWeights = this._widthWeights.reduce((s, t) => s + t, 0)
	}
	getHeightPerRow() {
		return this.heightRatio * this.fontSize
	}
	getLongestColumnLength() {
		return this.longestColumnLength
			?? Math.max(...this.columns.map(x => x.length))
	}
	getBottom(height = this.getHeightPerRow(), longestColumnLength = this.getLongestColumnLength()) {
		return this.bottomAutoAdjust
			? this.backgroundRect.y + height * longestColumnLength
			: this.backgroundRect.bottom

	}

	getCloneOfColumnsFilledWith(fill = null) {
		return (this.columns).map(x => x.map(_ => fill))
	}

	getCellCoordinates(pos) {
		let { x, y } = pos
		if (!this.backgroundRect.collidepoint(x, y)) return null
		x -= this.backgroundRect.x
		y -= this.backgroundRect.y
		const { widthWeights, totalWeights } = this
		const pieceWiseWidth = this.backgroundRect.width / totalWeights
		let i = 0
		let u = 0
		for (const colW of widthWeights) {
			u += colW * pieceWiseWidth
			if (u > x) break
			i += 1
		}
		const height = this.getHeightPerRow()
		let j = Math.floor(y / height)
		return [i, j]
	}
}
//#endregion

//#region Peep
class Peep {
	/**@type {Boolean} follows mouse or not */
	interactable = false
	/**@type {Boolean} drawn or not  */
	visible = true
	constructor(gameToAddTo) {
		gameToAddTo ??= game
		this.game = game
		this.x = this.game.rect.centerX
		this.y = this.game.rect.centerY
		this.radius = 400
		this.color = "midnightblue"
		this.tag = "Peep"
	}
	update() {
		if (!this.interactable) return
		this.x = this.game.mouser.pos.x
		this.y = this.game.mouser.pos.y
	}
	draw(ctx) {
		if (!this.visible) return
		const { x, y, radius, color } = this
		ctx.beginPath()
		ctx.rect(0, 0, this.game.WIDTH, this.game.HEIGHT)
		ctx.arc(x, y, radius, 0, Math.PI * 2)
		ctx.closePath()
		ctx.fillStyle = color
		ctx.fill("evenodd")
	}

}
//#endregion