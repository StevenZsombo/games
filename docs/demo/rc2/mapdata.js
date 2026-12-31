/**
 * @typedef {object} TiledLayer
 * @property {number[]} data
 * @property {number} height
 * @property {number} id
 * @property {string} name
 * @property {number} opacity
 * @property {"tilelayer"} type
 * @property {boolean} visible
 * @property {number} width
 * @property {number} x
 * @property {number} y
 *
 * @typedef {object} TiledMapJson
 * @property {number} compressionlevel
 * @property {number} height
 * @property {boolean} infinite
 * @property {TiledLayer[]} layers
 * @property {number} nextlayerid
 * @property {number} nextobjectid
 * @property {string} orientation
 * @property {string} renderorder
 * @property {string} tiledversion
 * @property {number} tileheight
 * @property {{firstgid: number, source: string}[]} tilesets
 * @property {number} tilewidth
 * @property {"map"} type
 * @property {string} version
 * @property {number} width
 *
 * @typedef {object} MAP
 * @property {number[]} wall
 * @property {number[]} floor
 * @property {number[]} ceil
 * @property {number[]} enemies
 * @property {TiledMapJson} json
 */
let MAP
const getMAP = async () => {
    /**@type {TiledMapJson} */
    const json =
        await (await fetch("./mapping/test32.tmj")).json()









    const find = str => json.layers.find(x => x.name == str).data
    // const need = "wall floor ceil".split(" ")
    return {
        wall: find("wall"),
        floor: find("floor"),
        ceil: find("ceil"),
        enemies: find("enemies"),
        json
    }
}