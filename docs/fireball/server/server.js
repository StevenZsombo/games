//#region univ
var univ = {
    isOnline: false, //server is offline!
    PORT: 80,
    framerateUnlocked: false,
    dtUpperLimit: 1000 / 15,//1000 / 30,
    denybuttons: false,
    showFramerate: true,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: "high", // options: "low", "medium", "high"
    canvasStyleImageRendering: "auto", //options: "auto", "smooth", "crisp-edges", "pixelated"
    //BROKEN
    fontFile: null, // "resources/victoriabold.png" //set to null otherwise
    //BROKEN
    filesList: "", //space-separated
    on_each_start: null,
    on_first_run: null,
    on_first_run_blocking: null,
    on_first_run_async: null,
    //async function. overrides on_first_run_blocking
    on_next_game_once: null,
    on_beforeunload: null,
    allowQuietReload: true,
    acquireNameStr: "Your English name (at least 4 letters):", //for chat
    acquireNameMoreStr: "(English name + homeroom)" //for Supabase
}
//#endregion



const listener = new Listener()
chat = listener.chat
let disconnectedIndicator = null
chat.on_disconnect = () => disconnectedIndicator ??= GameEffects.popup("LOST CONNECTION...", { floatTime: Infinity, posFrac: [.5, .2], moreButtonSettings: { color: "red" } })
chat.on_join = () => { disconnectedIndicator?.close(); disconnectedIndicator = null }
Chat.defaultWeeInterval = 250
Chat.defaultWeeRetries = 5
Chat.defaultSpamRetries = 1000

const ob = new Observatory()
const em = new EventManager()
const EM = {}
const bpop = str => GameEffects.popup(str, GameEffects.popupPRESETS.sideError)
const gpop = str => GameEffects.popup(str, GameEffects.popupPRESETS.leftGreen)
const bigbadpop = str => GameEffects.popup(str, GameEffects.popupPRESETS.bigRed)
const sessionID = MM.randomID() + MM.randomID()

/**@type {{str:str,time:number,type:str}[]} - and other details*/
const eventLog = []


class Person extends Participant {
    initialize() {

    }

    /**@type {?Player} */
    player = null

    kick() {
        this.wee("eval",
            "setTimeout(()=>{localStorage.clear();chat.silentReload();},100)"
        )
            .then(() => gpop("Kicked " + this.name))
            .catch(() => bpop("Failed to kick " + this.name))
            .finally(() => {
                const i = Player.ALL.indexOf(this.player)
                if (i != -1) Player.ALL.splice(i, 1)
                this.player.targetable = false
                this.player = null
                listener.persons.delete(this.nameID)
            })
    }

    rename(newName) {
        this.wee("eval", `chat.forceNameSilent("${newName}")`)
            .then(() => gpop("Renamed to " + this.name))
            .catch(() => bpop("Failed to rename " + this.name))
    }

}

class Game extends GameShared {
    //#region initialize_more
    initialize_more() {

    }
    initServerUI() {
        const logWindow = this.logWindow =
            Button.fromRectShallow(this.rect.copy.stretch(.8, .8))
        let startIndex = 0
        const totalRows = 25
        logWindow.dynamicText = () =>
            `(Displaying ${startIndex}-${Math.min(startIndex + totalRows, eventLog.length)}/${eventLog.length})\n` +
            eventLog.map(x => x.str).slice(startIndex, startIndex + totalRows).join("\n")
        logWindow.on_wheel = (delta) => {
            startIndex += (delta > 0 ? 1 : -1)
            startIndex = MM.clamp(startIndex, 0, eventLog.length - 2)
        }
        logWindow.color = "white"
        logWindow.outline = 3
        // this.add_drawable(logWindow, 3)
        logWindow.font_font = "myMonospace"
        logWindow.fontSize = 28
        logWindow.textSettings.textAlign = "left"
        logWindow.textSettings.textBaseline = "top"
        logWindow.leftat(this.rect.left)
        logWindow.centeratY(this.rect.centerY)
        // Button.make_stretchable(logWindow, { layer: 3 })
        Button.make_draggable(logWindow)


        const serverButton = this.serverButton = new Button({
            width: 200, height: 100, txt: "SERVER",
            y: 0, x: this.WIDTH - 200,
            isBlocking: true,
        })
        /**@param {Player} p */
        const playerDDM = p => {
            GameEffects.dropDownBetter(
                [
                    ["Rename", () => GameEffects.inputBoxFromRectPromise().then(
                        x => { if (x && x.length > 2) p.person.rename(x) }
                    )],
                    ["Kick", () => p.person.kick()],
                    ["eval", () => GameEffects.inputBoxFromRectPromise().then(
                        x => p.person.wee("eval", x)
                            .then(() => gpop("Eval sent to " + p.person.name))
                            .catch(() => bpop("Failed to send eval to " + p.person.name))
                    )
                    ]
                ]
            )
        }
        serverButton.on_release = () => {
            if (!Player.ALL.length) return
            const d = GameEffects.dropDownBetter(
                Player.ALL.map(x => [x.person.name, () => playerDDM(x)])
            )

        }
        this.add_drawable(serverButton, 6)


        const table = this.table = new Button({
            color: "white",
            width: this.WIDTH * .8,
            height: this.HEIGHT * .6,
            textSettings: { textAlign: "left", textBaseline: "top" },
            isBlocking: true,
            font_font: "myMonospace"
        })
        table.bottomat(this.rect.bottom); table.rightat(this.rect.right)
        table.dynamicText = () => MM.tableStr(
            Player.ALL.map(p => [
                p.person.name, p.person.nameID,
                p.id,
                p.picID,
                p.machine.current.id,
                p.person.isConnected ? "OK" : "DISCONNECTED",
                p.hp,
                p.canPullFromGrimoire && p.BACKUPcanPullFromGrimoire,
                p.actives.length,
                p.passives.length,
                p.seen.length,
                p.totalDamageDealt,
                p.totalDamageTaken,
                p.totalHeal,
                p.totalUpgrades,
                p.totalKnockedDown,

            ]),
            "name nameID ID picID s conn hp pull? #act #pas #seen DEALT TAKEN HEAL UP KNOCK".split(" ")
        )
        // Button.make_stretchable(table, { layer: 5 })
        Button.make_draggable(table)
        // this.add_drawable(table, 5)

        const grimTable = this.grimTable = new Button({
            color: "white",
            width: this.WIDTH * .7,
            height: this.HEIGHT * .6,
            textSettings: { textAlign: "left", textBaseline: "top" },
            isBlocking: true,
            font_font: "myMonospace"
        })
        grimTable.dynamicText = () => MM.tableStr(
            Spell.GRIMOIRE.map(x => [
                x.id,
                RULES.SPELL_NAMES[x.id],
                x.isActive,
                x.seenHistory.map(x => x.person.name ?? "?").join(","),
                x.isBeingSolvedBy?.person?.name ?? "",
                x.isInGrimoire,
                RULES.TIER_STRINGS[x.tier],
                x.isActive ? MM.toMMSS(x.timeLeft) : ""
            ]),
            "id _ isActive seenBy isSolvedBy isInGrim Tier MMSS".split(" ")
        )
        grimTable.topleftat(70, 170)
        // Button.make_stretchable(grimTable, { layer: 5 })
        Button.make_draggable(grimTable)
        // this.add_drawable(grimTable, 5)
        this.tableMall = new Malleable(grimTable, table, logWindow)
        this.tableMall.components.forEach(x => {
            x.isBlocking = true
            x.on_click = () => {
                this.tableMall.components =
                    MM.putAsLast(x, this.tableMall.components)
            }
        })
        this.add_drawable(this.tableMall, 5)
        const grimButton = serverButton.copy
        grimButton.move(-grimButton.width, 0)
        grimButton.txt = "Grimoire"
        grimButton.on_release = () => GameEffects.dropDownBetter(
            // Spell.GRIMOIRE.map(x=>)
            [
                [
                    `allowPullingFromGrimoire = ${this.allowPullingFromGrimoire}`,
                    () => this.allowPullingFromGrimoire = !this.allowPullingFromGrimoire
                ],
                [
                    `masterPause = ${this.masterPause}`, () => this.masterPause = !this.masterPause
                ],
                [
                    "END GAME", () => GameEffects.dropDownBetter(
                        [["No", () => { }], ["Yes", () => this.endGame()]]
                    )
                ],
                /*
                ["Reset all inactive tiers", () => Spell.GRIMOIRE.forEach(x => {
                    if (!x.isActive) x.tier = 0
                })],
                ["Put all inactive back", () =>
                    Spell.GRIMOIRE.forEach(x => {
                        if (!x.isActive) x.isInGrimoire = true
                    })],
                */
                ["UI: Spells/Players/Logs", () => GameEffects.dropDownBetter([
                    [grimTable.visible ? "Hide spells" : "Show spells", () => grimTable.toggleActive()],
                    [table.visible ? "Hide players" : "Show players", () => table.toggleActive()],
                    [logWindow.visible ? "Hide logs" : "Show logs", () => logWindow.toggleActive()],
                ])],
                ["D: advanceQueue ALL", () => Player.ALL.map(p => this.advanceQueue(p))],
                ["D: let pull all", () => Player.ALL.forEach(x => x.canPullFromGrimoire = true)],
                ["MASS EVAL", () => GameEffects.inputBoxFromRectPromise().then(
                    x => chat.spam("eval", x))],
                ["Screenshot", () => game.once(() => Cropper.screenshot("fireball"))],
                ["EXPORT all", () => this.exportALL()]
            ], { moreButtonSettings: { width: 500 } }
        )
        this.add_drawable(grimButton, 6)



        eventLog.push({
            str: "Game has been initialized.",
            type: "init",
            time: Date.now(),
        })

    }
    async initialize_async() {

        await chat.asapPromise()
        chat.spam("eval", "chat.silentReload()")
        chat.eggs("enter", (_, person) => {
            if (!Player.ALL.find(x => x.person === person)) {
                Player.ALL.push(new Player(person))
            }
            return {
                RULES,
                sessionID,
                AVAILABLE_NAMES:
                    RULES.STUDENTS.filter(k => !Player.ALL.find(x => x.person.name == k)),
            }
        })
        chat.eggs("isnamecool", val => Player.ALL.map(x => x.person.name).indexOf(val) == -1)
        chat.eggs("setmypic", (val, person) => person.player.picID = val)
        chat.eggs("whatsmyid", /**@param {Person} person */(_, person) => {
            return person.player.id
        })

        chat.eggs("attempt", ([id, guess], person) => {
            if (this.masterPause)
                return {
                    correct: false,
                    reason: "Game is not running - your answer is ignored by the server."
                }
            return this.attempt(Spell.GRIMOIRE[id], person.player, guess)
        })

        chat.eggs("pull",/**@param {Person} person */(_, person) => {
            if (!this.allowPullingFromGrimoire) return
            if (this.masterPause) return
            if (!person.player.BACKUPcanPullFromGrimoire) return
            if (
                person.player.canPullFromGrimoire
            ) {
                this.pullFromGrimoire(person.player)
                person.player.canPullFromGrimoire = false
            }
        })

        chat.eggs("attack", (targetNameID, person) => {
            if (this.masterPause) return "Game is not running."
            return this.target(
                person.player,
                Player.ALL.find(x => x.person.nameID == targetNameID)
            )
        })

        this.initServerUI()

        this.masterPause = false
        this.masterPauseBC = false

        this.allowPullingFromGrimoire = MASTER.ALLOW_PULLING_ON_START
        this.tickSpellSecondsInterval = setInterval(
            () => this.tickSpellSeconds(1000),
            1000
        )
        //broadcast interval setup (with timers for dynamic!)
        this.broadcastIntervalDelay = MASTER.BROADCAST_INTERVAL
        this.broadcastAction = () => {
            if (this.broadcastIntervalDelay == 0) {
                console.log("STOPPED BROADCASTING. SAFE TO RESTART")
                return
            }
            this.sendBC({ checkForPermission: false })
            setTimeout(() => this.broadcastAction(), this.broadcastIntervalDelay)
        }
        this.broadcastAction()

        if (MASTER.AUTOSAVE_INTERVAL_FULL)
            this.autoSaveIntervalFull = setInterval(
                () => this.exportALL(), MASTER.AUTOSAVE_INTERVAL_FULL)
        if (MASTER.AUTOSAVE_INTERVAL_MINIMAL)
            this.autoSaveIntervalMinimal = setInterval(
                () => this.exportALL({ minimalOnly: true }), MASTER.AUTOSAVE_INTERVAL_MINIMAL)


        RULES.DEMO_MODE && GameEffects.popup("Started in demo mode!", undefined, GameEffects.popupPRESETS.megaBlue)


    }
    //#endregion



    ///end initialize_more^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    ///                                         ^^^^INITIALIZE^^^^                                                   ///
    ///                                                                                                              ///
    ///                                               UPDATE                                                         ///
    /// start update_more:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
    //#region update_more

    update_more(dt) {
    }

    //#endregion
    ///end update_more^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    ///                                           ^^^^UPDATE^^^^                                                     ///
    ///                                                                                                              ///
    ///                                                DRAW                                                          ///
    ///start update_more::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
    //#region draw_more

    draw_more(screen) {
    }
    //#endregion
    ///end draw_more^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    ///                                            ^^^^DRAW^^^^                                                      ///
    ///                                                                                                              ///
    ///                                              NEXT_LOOP                                                       ///
    ///start next_loop_more:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
    //#region next_loop_more
    next_loop_more() {
    }//#endregion
    ///end next_loop_more^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    ///                                          ^^^^NEXT_LOOP^^^^                                                   ///
    ///                                                                                                              ///
    ///                                                                                                              ///
    /// ////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    /**@param {Player} player  */
    pullFromGrimoire(player) {
        if (player.actives.length >= RULES.MAX_ACTIVES) return //will reset canPullState externally
        const availableSpells = Spell.GRIMOIRE
            .filter(x => x.isInGrimoire)
            .filter(x => !player.seen.includes(x))
        if (!availableSpells.length) {
            bigbadpop(`${player.person.name} cannot pull any spells from the Grimoire.`)
            player.person.spam("infopop", "There are no spell left in the Grimoire.")
            return //missed the early return, oops!
        }
        const leastSeenNumber = Math.min(...availableSpells.map(x => x.seenHistory.length))
        let leastSeenFiltered = availableSpells.filter(x => x.seenHistory.length == leastSeenNumber)
        if (!leastSeenFiltered.length) leastSeenFiltered = availableSpells
        const lowestBucket = Math.min(...leastSeenFiltered.map(x => x.bucket))
        let lowestFiltered = leastSeenFiltered.filter(x => x.bucket == lowestBucket)
        if (!lowestFiltered.length) lowestFiltered = leastSeenFiltered
        const chosenSpell =
            lowestFiltered[MM.randomIndex(lowestFiltered.length)]
        chosenSpell.isInGrimoire = false
        if (RULES.HEAL_WHEN_PULLING_FROM_GRIMOIRE) {
            player.hp += RULES.HEAL_WHEN_PULLING_FROM_GRIMOIRE
            player.totalHeal += RULES.HEAL_WHEN_PULLING_FROM_GRIMOIRE
            eventLog.push({
                str: `${player.person.name} healed for ${RULES.HEAL_WHEN_PULLING_FROM_GRIMOIRE} HP by pulling a spell from the Grimoire.`,
                type: "healFromGrimoire",
                time: Date.now(),
                player: player.id
            })
            if (player.hp > RULES.MAX_HP) player.hp = RULES.MAX_HP
            player.stampHP()
            //this.sendBC() //not needed: done below anyways
        }
        this.assignSpellToPlayer(chosenSpell, player)

        eventLog.push({
            str: `${player.person.name} pulled ${RULES.SPELL_NAMES[chosenSpell.id]} ${RULES.TIER_STRINGS[chosenSpell.tier]} from the Grimoire.`,
            type: "pullFromGrimoire",
            player: player.id,
            spell: chosenSpell.id,
            time: Date.now(),
        })
        this.sendBC()

    }

    /**@param {Player} player @param {Spell} spell  */
    assignSpellToPlayer(spell, player) {
        spell.timeLeft = RULES.TIME_FROM_TIER(spell.tier)
        player.actives.push(spell)
        spell.isActive = true
        spell.isBeingSolvedBy = player
        spell.seenHistory.push(player)
        spell.placeHistory.push(player.id)
        player.seen.push(spell)
    }

    /**@param {Spell} spell @param {Player} player */
    spellFizzlesOn(spell, player) {
        spell.unbind()
        player.actives = player.actives.filter(x => x !== spell)
        player.accolades.push([spell.id, -1]) //tier -1 means failure!
        const lastOwner =
            spell.placeHistory.length < 2 //[-1] means it came from the grimoire
                || spell.placeHistory.at(-2) == -1//-1 means it came from the grimoire
                ? null
                : Player.ALL.find(x => x.id === spell.placeHistory.at(-2)) //null/undefined will fail this anyways
        spell.placeHistory.push(-1) //-1 means back to grimoire
        const dmg = RULES.DAMAGE_FROM_TIER(spell.tier)
        player.hp -= dmg
        player.totalDamageTaken += dmg //taken is always added to stats...
        if (lastOwner) lastOwner.totalDamageDealt += dmg //excludes grimoire!

        const str =
            `${player.person.name} took ${dmg} damage from ${RULES.SPELL_NAMES[spell.id]} ${RULES.TIER_STRINGS[spell.tier]}` +
            (lastOwner ? ` of ${lastOwner.person.name}.` : " they pulled from the Grimoire.")

        chat.spam("globalpop", str)



        eventLog.push({
            str: str,
            attacker: spell.lastOwner?.id ?? -1,
            type: "spellFizzlesOn",
            victim: player.id,
            spell: spell.id,
            dmg: dmg,
            time: Date.now(),
        })
        player.stampHP()
        // this.advanceQueue(player)

        if (RULES.ALLOW_PULLING_FROM_GRIMOIRE_AFTER_ANY_FIZZLE)
            player.canPullFromGrimoire = true

        this.maybeReturn(spell)

        if (player.hp <= 0) return this.playerDowned(player) //calls sendBC anyways
        this.sendBC()
    }

    maybeReturn(spell) {
        if (!RULES.FIZZLE_AUTO_RETURN_WITHOUT_SERVER) return
        spell.tier =
            RULES.FIZZLE_AUTO_RETURN_WITHOUT_SERVER_TIER_FUNCTION(spell.tier)
        spell.isInGrimoire = true
    }

    /**@param {Player} player */
    playerDowned(player) {
        const allSpells = player.actives.concat(player.passives)
        player.s.downed.setAsCurrent()
        player.totalKnockedDown += 1 //stats should not be part of state change.
        eventLog.push({
            str: `${player.person.name} downed for ${RULES.REVITALIZE_TIMEOUT_SECONDS} seconds.`,
            player: player.id,
            type: "playerDowned",
            time: Date.now(),
        })
        allSpells.forEach((spell) => this.maybeReturn(spell))
        this.sendBC()
    }

    /**@param {Spell} spell @param {Player} player */
    spellUpgradedByPlayer(spell, player) {
        if (spell.isBeingSolvedBy != player) return console.error("BADNESS spell upgraded by player it is not being solved by", { player, spell }) //weird stuff?
        spell.unbind()
        const timeLeftMinutes = spell.timeLeft / 60 / 1000
        const tiersUpgraded =
            MM.clamp(Math.floor(timeLeftMinutes),
                RULES.MIN_TIERS_UPGRADED_AT_ONCE,
                RULES.MAX_TIERS_UPGRADED_AT_ONCE)
        spell.tier += tiersUpgraded
        if (spell.tier > RULES.MAX_TIER) spell.tier = RULES.MAX_TIER
        const heal = RULES.HEAL_FROM_NUMBER_OF_TIERS_UPGRADED_FUNCTION(tiersUpgraded)
        player.hp += heal
        player.totalHeal += heal
        player.totalUpgrades += tiersUpgraded
        if (player.hp > RULES.MAX_HP) player.hp = RULES.MAX_HP
        player.stampHP()
        const ind = player.actives.indexOf(spell)
        if (ind != -1) { player.actives.splice(ind, 1) }
        else { console.error("BADNESS upgraded spell isn't active", { player, spell }) }
        player.owned.push(spell)
        spell.ownerHistory.push(player)
        player.accolades.push([spell.id, spell.tier])
        player.person.spam("localpop", `You upgraded ${RULES.SPELL_NAMES[spell.id]} by ${tiersUpgraded} tiers!\nYou healed ${heal} hp, and can now target someone to possibly deal ${RULES.DAMAGE_FROM_TIER(spell.tier)} damage!`)
        const str = `${player.person.name} upgraded ${RULES.SPELL_NAMES[spell.id]} to Tier ${RULES.TIER_STRINGS[spell.tier]}, and healed for ${heal}HP.`
        chat.targetSpam(
            Player.ALL.filter(x => x != player),
            "globalpop", str
        )
        eventLog.push({
            str,
            player: player.id,
            type: "spellUpgradedByPlayer",
            heal,
            time: Date.now(),
        })

        //if no valid target is left:
        if (Player.ALL.every(x => x.seen.includes(spell))) {
            player.person.wee("serverpop", `Everyone has already seen that spell, so you cannot attack anyone with it.`)
                .then(_ => gpop(`${player.person.name} ran out of targets.`))
                .catch(_ => bpop(`BADNESS: ${player.person.name} could not be notified about running out of targets.`))
            if (RULES.HEAL_WHEN_OUT_OF_TARGETS) {
                player.hp += RULES.HEAL_WHEN_OUT_OF_TARGETS
                if (player.hp > RULES.MAX_HP) player.hp = RULES.MAX_HP
                player.stampHP()
            }
            eventLog.push({
                type: "outOfTargets",
                player: player.id,
                spell: spell.id,
                time: Date.now(),
                str: `${player.person.name}'s ${RULES.SPELL_NAMES[spell.id]} ${RULES.TIER_STRINGS[spell.tier]} has no targets available` +
                    (RULES.HEAL_WHEN_OUT_OF_TARGETS ? ` and is instead consumed for ${RULES.HEAL_WHEN_OUT_OF_TARGETS} HP.` : ".")
            })
            // this.advanceQueue(player)
            return
        }

        player.wielding = spell
        player.s.targeting.setAsCurrent()

        player.person.wee("targeting") //notify last!
            .then(_ => gpop(`${player.person.name} began targeting.`))
            .catch(_ => bpop(`BADNESS: ${player.person.name} cannot target!`))

        if (RULES.ALLOW_PULLING_FROM_GRIMOIRE_AFTER_ANY_SOLVE) {
            player.canPullFromGrimoire = true
        }
        this.maybeReturn(spell)
        this.sendBC()
    }

    tickSpellSeconds(dt = 1000) {  //called every second?
        if (this.masterPause) return
        for (const player of Player.ALL) {
            if (player.ticking) { //instead of a managed state?
                player.actives.forEach(spell => {
                    spell.timeLeft -= dt
                    if (spell.timeLeft < 0) this.spellFizzlesOn(spell, player)
                })
            }
            if (player.s.targeting.isCurrent) {
                player.targetingTimeLeft -= dt
                if (player.targetingTimeLeft <= 0) {

                    /*
                    //let it fizzle lol!
                    eventLog.push({
                        type: "failedTargeting",
                        player: player.id,
                        spell: player.wielding.id,
                        str: `${player.person.name} failed targeting their newly upgraded spell, so it blew up in their own face.`,
                        time: Date.now(),
                    })
                    this.spellFizzlesOn(player.wielding, player)
                    player.s.fighting.setAsCurrent()
                    */
                    const spell = player.wielding
                    eventLog.push({
                        type: "didNotAttack",
                        player: player.id,
                        spell: player.wielding.id,
                        str: `${player.person.name} did not attack with ${RULES.SPELL_NAMES[spell.id]} ${RULES.TIER_STRINGS[spell.tier]} so it returns to the Grimoire.`,
                        time: Date.now(),
                    })
                    player.person.spam("serverpop",
                        `You did not attack with ${RULES.SPELL_NAMES[spell.id]} ${RULES.TIER_STRINGS[spell.tier]} so it returns to the Grimoire.`
                    )
                    player.s.fighting.setAsCurrent()
                    this.sendBC()
                }
            } else if (player.s.downed.isCurrent) {
                player.downedTimeLeft -= dt
                if (player.downedTimeLeft <= 0) {
                    eventLog.push({
                        str: `${player.person.name} is back in the game with ${RULES.REVITALIZE_HP} HP!`,
                        type: "revitalize",
                        player: player.id,
                        time: Date.now(),
                    })
                    player.s.fighting.setAsCurrent()
                    this.sendBC()
                }
            } else this.advanceQueue(player)
        }
    }

    /**@param {Spell} spell @param {Player} player  @param {number} guess  */
    attempt(spell, player, guess) {
        if (!spell || !player || (spell.isBeingSolvedBy != player)) {
            console.error("invalid attempt", spell, player, guess)
            bpop("BADNESS: see console")
            return { correct: false, reason: "Error. Server failure." }
        }
        if (RULES.ACCURACY_FUNCTION(guess, spell.solution)) {
            this.spellUpgradedByPlayer(spell, player)
            return { correct: true }
        } else {
            return { correct: false, reason: `Your answer of ${guess} is incorrect.` }
        }
    }
    /**@param {Player} attacker  @param {Player} defender*/
    target(attacker, defender) {
        const spell = attacker.wielding
        if (!spell) return (bpop(`BADNESS: target command from ${attacker.person.name} but not wielding any spell.`), "ERROR: INVALID REQUEST")
        if (attacker == defender) return `Can't target yourself, dummy.`
        if (!defender) return `ERROR: Selected player somehow doesn't exist??\nAsk the teacher for help.`
        if (!defender.targetable) {
            if (defender.s.downed.isCurrent) return `${defender.person.name} is downed and cannot be targeted.`
            if (defender.s.spectating.isCurrent) return `${defender.person.name} is spectating and cannot be targeted.`
            bpop(`Somehow ${defender.person.name} is untargetable?`)
            return `ERROR: selected player is untargetable but not sure why.\nAsk the teacher for help`
        }
        if (defender.seen.includes(spell)) return `${defender.person.name} already already seen that spell and cannot be targeted.`

        if (defender.actives.length >= RULES.MAX_ACTIVES) {
            if (defender.passives.length >= RULES.MAX_PASSIVES
                &&
                !Player.ALL
                    .filter(x => x != attacker)
                    .filter(x => x.targetable)
                    .every(x =>
                        x.actives.length >= RULES.MAX_ACTIVES && x.passives.length >= RULES.MAX_PASSIVES
                    )
            ) return `${defender.person.name} already has too many passive spells and cannot be targeted.`
            //passive slot is easy to fill
            defender.passives.push(spell)
            spell.timeLeft = spell.timeLeft = RULES.TIME_FROM_TIER(spell.tier)
        } else this.assignSpellToPlayer(spell, defender)
        attacker.wielding = null
        attacker.targetingTimeLeft = 0
        eventLog.push({
            str: `${attacker.person.name} attacks ${defender.person.name} with a Tier ${RULES.TIER_STRINGS[spell.tier]} spell.`,
            attacker: attacker.id,
            defende: defender.id,
            spell: spell.id,
            type: "target",
            time: Date.now(),
        })
        attacker.s.fighting.setAsCurrent()
        this.advanceQueue(attacker)
        this.sendBC()//why not?
        return `Succesfully attacked ${defender.person.name}.\nThey have ${MM.toMMSS(RULES.TIME_FROM_TIER(spell.tier))} to solve, or else they take ${RULES.DAMAGE_FROM_TIER(spell.tier)} damage.` //successful attack!
    }



    /**@param {Player} player */
    advanceQueue(player) {
        if (RULES.ALLOW_PULLING_FROM_GRIMOIRE_WHENEVER_EMPTY
            && player.actives.length == 0
            && player.passives.length == 0
        ) player.canPullFromGrimoire = true
        if (player.actives.length == RULES.MAX_ACTIVES) return
        if (player.passives.length == 0) return
        const firstPassive = player.passives.shift()
        this.assignSpellToPlayer(firstPassive, player)
    }



    sendBC({ checkForPermission = true } = {}) {
        if (checkForPermission && !MASTER.PERMISSION_TO_SEND_BROADCAST_ON_EVENT) return
        if (this.masterPauseBC) return
        // const playersData = Player.ALL.map(x => x.person.name)
        const BCdata = this.getBCdata()

        chat.spam("bc", BCdata)
    }


    localStorageReadLatestSave() {
        localStorage.getItem(MASTER.LOCALSTORAGE_KEY_MINIMAL) //only minimal is saved to local now
        /*
        return {
            full: localStorage.getItem(MASTER.LOCALSTORAGE_KEY),
            minimal: localStorage.getItem(MASTER.LOCALSTORAGE_KEY_MINIMAL),
        }
        */
    }
    safeEventLog() {
        return eventLog.map(e => {
            const good = []
            Object.entries(e).forEach(([k, v]) => {
                if (v !== null && (typeof v === "object") || (typeof v === "function"))
                    return console.error(k, v, e, "of eventLog is not primitive!")
                good.push([k, v])
            })
            return Object.fromEntries(good)
        })
    }
    exportALL({ minimalOnly = false } = {}) {
        console.log("Attempting to save...")
        try {
            const objMin = {
                eventLogStr: eventLog.map(x => x.str),
                eventLog: this.safeEventLog(),
                table: this.table.txt,
                grimTable: this.grimTable.txt,
                hpLog: Player.ALL.map(p => //don't concat anything in there.
                    [p.person.name, p.person.nameID, p.id, p.hp, p.hpLog]),
                time: Date.now(),
            }
            const minimalBackup =
                JSON.stringify(objMin)
            if (minimalOnly) {
                MM.localStorageBackup(MASTER.LOCALSTORAGE_KEY_MINIMAL, 5)
                localStorage.setItem(MASTER.LOCALSTORAGE_KEY_MINIMAL, minimalBackup)
                console.log("created minimal backup")
            }
            if (minimalOnly) return
            try {
                MM.downloadFile(
                    minimalBackup, "fireballMinimal" + MM.dateAndTimeShort() + ".json"
                )
            }
            catch { console.error("Failed to save minimal file") }
            try {
                const str =
                    JSON.stringify({ ...(objMin ?? {}), ... this.getFullSaveData() })
                console.log("Full save creation success.")
                MM.downloadFile(
                    str, "fireball" + MM.dateAndTimeShort() + ".json"
                )
                console.log("Save to file successful!")
                return str
            } catch { }
        } catch (e) {
            console.error("Failed to export:", e)
            bpop(`Failed to export: ${e}`)
        }
    }

    getFullSaveData() {
        return {
            BC: this.getBCdata(),
            Spell_GRIMOIRE: Spell.GRIMOIRE.map(x =>
                [
                    x.id,
                    x.tier,
                    x.isActive,
                    x.isBeingSolvedBy?.id,
                    x.img,
                    x.placeHistory,
                    x.seenHistory.map(x => x.id),
                    x.isInGrimoire,
                    x.ownerHistory.map(x => x.id),
                    x.pic,
                    RULES.SPELL_NAMES[x.id],
                    RULES.TIER_STRINGS[x.tier],
                    x.timeLeft,
                ]),
            Player_ALL: Player.ALL.map(x => [
                x.id,
                x.person?.name,
                x.nameID,
                x.person?.nameID,
                x.accolades,
                x.actives.map(x => x.id),
                x.passives.map(x => x.id),
                x.canPullFromGrimoire,
                x.downedTimeLeft,
                x.getStateID?.(),
                x.getStateInfo?.(),
                x.hp,
                x.hpLog,
                x.owned?.map(x => x.id),
                x.picID,
                x.seen.map(x => x.id),
                x.targetable,
                x.targetingTimeLeft,
                x.ticking,
                x.totalDamageDealt,
                x.totalDamageTaken,
                x.totalHeal,
                x.totalKnockedDown,
                x.totalUpgrades,
                x.wielding?.id,
            ]),
            pingRecord: chat.pingRecord,
            pingStats: chat.getPingStats(),
            //TODO: create extraction for networking stuff
        }
    }

    endGame() {
        Player.ALL.forEach(x => {
            x.s.spectating.setAsCurrent()
            x.actives.length = 0
            x.passives.length = 0
            x.wielding = null
            x.canPullFromGrimoire = false
            x.BACKUPcanPullFromGrimoire = false
        })
        Spell.GRIMOIRE.forEach(x => {
            x.unbind()
            x.isInGrimoire = false
            x.timeLeft = 1000 * 60 * 60 //an hour?
        })
        chat.spam("serverpop", "Game has ended.")
        gpop("Game has ended.")
        eventLog.push({
            str: "The game has ended.",
            time: Date.now(),
            type: "endGame"
        })
    }

} //this is the last closing brace for class Game




//#region dev options
/// dev options dev.dev.dev.
const dev = {
    // cheat: () => {        console.table(Spell.GRIMOIRE.map(x => [x.id, RULES.SPELL_NAMES[x.id], x.solution]))    },
    n: findStr => Player.ALL.find(x => x.person.name.toLowerCase().startsWith(findStr.toLowerCase())),
    s: idOrName => Spell.GRIMOIRE[typeof idOrName === "number" ? idOrName : RULES.SPELL_NAMES.findIndex(x => x.toLowerCase().startsWith(idOrName.toLowerCase()))],
    POP: x => chat.spam("serverpop", x),
    COUNTDOWN: (msg, seconds) => {
        GameEffects.countdown(msg, seconds)
        chat.spam("eval", `GameEffects.countdown("${msg}", ${seconds})`)
    },

}/// end of dev

