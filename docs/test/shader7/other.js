const sm = new ShaderManager(300, 500)
const gl = sm.gl


const myTexture1 = sm.createTexture("float" or "int" or "uint", 5000, 5000)
const myTexture2 = sm.createTexture("float" or "int" or "uint", 5000, 5000)
const myTexture3 = sm.createTexture("float", 2000) //columns default to 1

const moveP = sm.linkProgram("vssource goes here", "fssource goes here",

    {
        //opts no longer has in and out
        mode, uniforms, names, count, setup, cleanup //new, is called automatically after run()
    }
)

const drawP = sm.linkProgram(
    //same...
)


//sm.run is now sm.setup() -> sm.run_more()=>{} -> sm.cleanup()
//where sm.run_more is an empty function, to be overriden
//none of the programs run automatically
sm.run_more = () => {
    moveP.run([myTexture1, myTexture3], [myTexture2]) //takes in[], out[] explicitly now. no longer has dt, sets manual uniform if necessary
        ;
    [myTexture1, myTexture2] = [myTexture2, myTexture1] //pingpong no longer exists. is done manually when relevant
    //also create helper function sm.swap(myTexture1,myTexture2)
    drawP.run([myTexture2]) //if no output, uses sm.canvas
}
sm.run() //manual execution

textures still have .write and .read and .readAsync