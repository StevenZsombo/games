//@ts-nocheck


const seed = "abcde"//"rvjqnghc"//"abcde"

let Istart = 60//1239//60
let Ilen = 8//16//8
let pwd = seed
let index = 0
let N = 0

while (pwd.length <= Istart + Ilen) {
    N++
    pwd += pwd.slice(0, N).split("").reverse().join("")
    pwd = pwd.slice(1)
    console.log(pwd, N)
}

console.log(pwd.slice(Istart, Istart + Ilen))