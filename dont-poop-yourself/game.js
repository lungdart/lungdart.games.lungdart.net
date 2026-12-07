import { getAvatar } from "https://games.lungdart.net/avatar.js";
import { draw, SPOT } from "./scene.js";
import { sfx, unlock, setMuted, isMuted } from "./sound.js";
import { ENDINGS, ORDER, KIND_LABEL } from "./endings.js";

const $ = (s) => document.querySelector(s);
const canvas = $("#c"), ctx = canvas.getContext("2d");
const logEl = $("#log"), input = $("#cmd");
const SAVE = "dpy-endings-v1", BEST = "dpy-best-v1";
const GUT_SECONDS = 100; // how long you can hold it with no tricks
const WALK = 300;

let hero = { name: "You", skin: "#f2c9a0", hair: "#8a5a2b", hairStyle: "short", shirt: "#3b82c4", pants: "#3d4a5c", shoes: "#2a2a2a", accessory: "none" };
getAvatar().then((a) => a && (hero = a)).catch(() => {});

let found = new Set(JSON.parse(localStorage.getItem(SAVE) || "[]").filter((id) => ENDINGS[id]));
let S, playing = false;

function fresh() {
  return {
    pos: "couch", seat: "couch", heroX: SPOT.couch, targetX: SPOT.couch, onArrive: null, facing: 1, walking: false,
    pantsDown: false, belt: true, doorOpen: false, light: false, cat: "lid", lidUp: false,
    cabinetOpen: false, roll: "empty", spare: true,
    pooped: false, wipes: 0, wad: 0, flushed: false, washed: false, legsAsleep: false,
    tv: false, frontDoor: "closed", ufoSeen: false, holding: null,
    gut: 0, clench: 0, flicks: 0, prayed: false, magic: false, mom: 0, pets: 0, alert: 0, beat: 0,
    pizzaAt: 0, pizzaHere: false, pizzaGone: 0, policeAt: 0, poopedAt: 0,
    ended: null, fx: null, fxT: 0, pose: null, face: null, bubble: null, shake: 0, time: 0, particles: [],
  };
}
S = fresh();

// ---------------------------------------------------------------- text out

function log(text, cls = "") {
  const p = document.createElement("p");
  if (cls) p.className = cls;
  p.textContent = text;
  logEl.appendChild(p);
  while (logEl.children.length > 80) logEl.firstChild.remove();
  logEl.scrollTop = logEl.scrollHeight;
}
const say = (t) => log(t);
const bubble = (text, secs = 1.6, kind = "say") => (S.bubble = { text, until: S.time + secs, kind });
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ---------------------------------------------------------------- endings

function end(id, delay) {
  if (S.ended) return;
  const e = ENDINGS[id];
  S.ended = id;
  S.fx = e.fx; S.fxT = 0; S.particles = [];
  S.pose = e.pose || null; S.face = e.face || null;
  S.onArrive = null;
  if (e.pose && e.pose !== "jump") S.seat = null;
  if (e.fx === "police") S.frontDoor = "broken";
  if (e.fx === "pizza") S.frontDoor = "open";
  if (e.fx === "gamer") S.holding = "controller";
  if (e.kind === "bad" || e.kind === "weird") S.shake = 1;
  e.sound.forEach((n, i) => setTimeout(() => sfx[n] && sfx[n](n === "fart" ? 1.3 : undefined, n === "fart" ? 70 : undefined), i * 450));
  const isNew = !found.has(id);
  found.add(id);
  localStorage.setItem(SAVE, JSON.stringify([...found]));
  let best = null;
  if (id === "throne") {
    best = +localStorage.getItem(BEST) || 0;
    if (!best || S.time < best) localStorage.setItem(BEST, String(S.time));
  }
  log(`${e.emoji}  ${e.title.toUpperCase()}  ${e.emoji}`, "end");
  updateTrophy();
  const game = S;
  setTimeout(() => S === game && showEnding(id, isNew, best), delay ?? (id === "dream" ? 2600 : 2000));
}
const endWith = (id, text, delay) => { say(text); end(id, delay); };

function showEnding(id, isNew, prevBest) {
  const e = ENDINGS[id];
  $("#e-emoji").textContent = e.emoji;
  $("#e-kind").textContent = KIND_LABEL[e.kind];
  $("#e-kind").className = "kind " + e.kind;
  $("#e-title").textContent = e.title;
  $("#e-text").textContent = e.text;
  $("#e-new").hidden = !isNew;
  let extra = "";
  if (id === "throne") {
    extra = `Done in ${S.time.toFixed(1)} seconds.`;
    if (prevBest && S.time < prevBest) extra += " New best time! ⚡";
    else if (prevBest) extra += ` (Best: ${prevBest.toFixed(1)}s)`;
  }
  $("#e-extra").textContent = extra;
  $("#e-count").textContent = `Endings found: ${found.size} / ${ORDER.length}`;
  $("#ending").hidden = false;
  setTimeout(() => $("#again").focus(), 50);
}

// ---------------------------------------------------------------- the poop itself

function doPoop(forced) {
  if (S.pooped) return say("You're all done! Nothing left in the tank.");
  if (S.seat === "toilet") {
    if (S.cat === "lid") return end("catastrophe");
    if (!S.lidUp) return endWith("lid", forced ? "Your body decides it's time. Right now. On the closed lid—" : "You relax and let go... on the CLOSED LID—");
    if (!S.pantsDown) return endWith("fullydressed", forced ? "It's happening! But your pants are still—" : "You push. Something feels... very wrong. Your pants are still up!");
    S.pooped = true; S.poopedAt = S.time; S.gut = 0; S.face = null; S.shake = 0.3;
    sfx.fart(1.1, 85, 0.28); setTimeout(() => sfx.plop(), 900);
    bubble("Ahhhhh~", 2.4);
    say(forced ? "Your body decides for you — but you're in exactly the right spot! PLOP. Ahhhhh. 😌" : "You push... PLOP. Ahhhhh. Sweet, sweet relief. 😌");
    say("(You're not done yet, though. A true champion cleans up.)");
    return;
  }
  if (S.seat === "couch") return endWith("couch", forced ? "It's too late. The couch cushion takes the hit—" : "You decide to just... go. Right here. On the couch—");
  if (S.pantsDown) return endWith("floor", forced ? "It's coming and there's no toilet under you—" : "You squat right where you are. There is no toilet here—");
  endWith("pants", forced ? "It's too late. It's happening. Right now—" : "You decide to just poop. Right here. In your pants?! Okay then—");
}

// ---------------------------------------------------------------- moving around

const PLACE = { couch: "living room", room: "living room", door: "hallway", bath: "bathroom" };

function walkTo(spot, after) {
  S.targetX = SPOT[spot];
  S.onArrive = after || null;
  if (S.heroX === S.targetX && after) { S.onArrive = null; after(); }
}

// Get off whatever you're sitting on so you can move. Returns false if that ended the game.
function getUp() {
  if (S.seat === "toilet" && S.legsAsleep) { endWith("pins", "You try to get up. Your legs have no idea what you're asking. They're asleep—"); return false; }
  if (S.seat) say(S.seat === "couch" ? "You hop up off the couch." : "You get up off the toilet.");
  S.seat = null;
  if (S.pos === "couch") S.pos = "room";
  return true;
}

// Going somewhere with pants down is a bad idea — unless you're careful about it.
function pantsCheck(style) {
  if (!S.pantsDown) return true;
  if (style === "waddle" || style === "crawl") return true;
  endWith("faceplant", "You take one big step with your pants around your ankles and—");
  return false;
}

function travel(style, text) {
  if (style === "run") {
    S.gut = Math.min(99, S.gut + 7); S.shake = 0.4;
    say(text || "You jiggle-run. Everything sloshes. That was a mistake.");
  } else if (style === "waddle") say(text || "You penguin-waddle with your pants around your ankles. Surprisingly effective!");
  else if (style === "crawl") say(text || "You crawl on your hands and knees. Slow, but nothing falls out.");
  else if (text) say(text);
}

function goBath(style) {
  if (S.pos === "bath") return say(S.seat === "toilet" ? "You're literally sitting on the toilet." : "You're already in the bathroom! The toilet is RIGHT THERE.");
  if (!pantsCheck(style)) return;
  if (!getUp()) return;
  if (!S.doorOpen) {
    travel(style);
    walkTo("door", () => { sfx.bonk(); bubble("BONK!", 1.2, "shout"); S.shake = 0.3; });
    S.pos = "door";
    return say("You march straight into the closed bathroom door. BONK. 🤕");
  }
  travel(style);
  S.pos = "bath";
  walkTo("bath");
  say(S.light ? "You rush into the bathroom." : "You rush into the bathroom. It's pitch dark in here.");
}

function goRoom(style, toCouch) {
  if (S.pos === "bath" && S.pooped) {
    if (!pantsCheck(style)) return;
    if (!getUp()) return;
    return leaveBath();
  }
  if ((S.pos === "couch" || S.pos === "room") && !toCouch) return say("You're already in the living room. The bathroom is the OTHER way.");
  if (!pantsCheck(style)) return;
  if (!getUp()) return;
  travel(style);
  S.pos = "room";
  if (toCouch) {
    walkTo("couch", () => {});
    S.seat = "couch"; S.pos = "couch";
    return say("You flop back onto the couch. Comfy. Dangerously comfy.");
  }
  walkTo("room");
  say("You walk back into the living room. Why? WHY?");
}

function leaveBath() {
  S.pos = "room";
  walkTo("room");
  if (!S.flushed) return endWith("surprise", "You stroll out of the bathroom, whistling. Did you forget something? Like... flushing?");
  if (!S.washed) return endWith("germ", "You stroll out of the bathroom feeling great. Your unwashed hands feel great too. Too great.");
  end("throne");
}

// ---------------------------------------------------------------- bathroom stuff

function needBath(what) {
  if (S.pos !== "bath") { say(`The ${what} is in the bathroom.`); return false; }
  return true;
}
function needLight() {
  if (!S.light) { say("It's way too dark to see anything in here. Something nearby is purring..."); return false; }
  return true;
}

function setLight(on) {
  if (S.pos !== "bath" && S.pos !== "door") {
    if (!S.doorOpen) return say("The light switch is inside the bathroom, and the bathroom door is closed.");
    if (!pantsCheck()) return;
    if (!getUp()) return;
    S.pos = "door"; walkTo("door");
  }
  if (S.pos === "door" && !S.doorOpen) return say("The light switch is on the other side of this closed door.");
  const next = on === undefined ? !S.light : on;
  if (next === S.light) return say(S.light ? "The light is already on. Very bright. Very ready." : "It's already off. Very dark. Very spooky.");
  S.light = next; S.flicks++;
  sfx.click();
  if (S.flicks >= 6 && !S.pooped) {
    say("Click. Click. Click... Outside, the UFO blinks its lights right back at you. Uh oh.");
    return end("ufo", 2400);
  }
  if (S.light) say(S.cat === "lid" ? "Click! Light! You can see the toilet... and Mr. Whiskers, curled up asleep on the lid." : "Click! Let there be light.");
  else say("Click. Darkness.");
  if (S.flicks === 4) say("(Was that something blinking outside the window?)");
}

function liftLid() {
  if (!needBath("toilet")) return;
  if (S.seat === "toilet") return say("You're sitting on it! Get up first.");
  if (!needLight()) return;
  if (S.cat === "lid") return say("You can't! Mr. Whiskers is curled up on the lid, fast asleep. He weighs about a thousand pounds right now.");
  if (S.lidUp) return say("The lid's already up. The porcelain throne awaits.");
  S.lidUp = true; sfx.click();
  say("You lift the lid. The porcelain throne awaits. 🚽");
}
function closeLid() {
  if (!needBath("toilet")) return;
  if (!S.lidUp) return say("It's already closed.");
  if (S.seat === "toilet") return say("You're sitting on the seat. That's... not how lids work.");
  S.lidUp = false; sfx.click();
  say(S.pooped ? "You close the lid. Classy." : "You close the lid. ...Why would you do that RIGHT NOW?");
}

function catAction(kind) {
  if (S.pos !== "bath") return say("Mr. Whiskers is in the bathroom. Probably sleeping somewhere inconvenient.");
  if (kind === "sit") return sitToilet();
  if (!S.light) {
    if (kind === "move") return say("You pat around in the dark and feel something warm and fluffy. It growls. Maybe turn on a light first?");
    return say("You can't see him, but you can hear him purring somewhere in the dark.");
  }
  if (kind === "pet") {
    S.pets++; S.gut = Math.min(99, S.gut + 3); sfx.purr();
    if (S.cat === "lid" && S.pets >= 3) {
      S.cat = "floor"; sfx.meow();
      return say("Mr. Whiskers stretches, yawns, and finally hops down to the floor. He knew you were in a hurry. He didn't care.");
    }
    return say(S.cat === "lid" ? "You pet Mr. Whiskers. He purrs like a tiny motorboat. He does NOT move." : "You pet Mr. Whiskers. Purrrrr.");
  }
  if (kind === "talk") return say("You ask Mr. Whiskers to please move. He opens one eye, then closes it again.");
  if (kind === "kick") {
    if (S.cat !== "lid") return say("Leave poor Mr. Whiskers alone!");
    S.cat = "floor"; sfx.meow();
    return say("You would NEVER! You gently set him on the floor instead. He looks deeply betrayed.");
  }
  if (S.cat !== "lid") return say("He's already off the toilet, judging you from the floor.");
  if (S.seat === "toilet") return say("You're sitting on the toilet... wait, how are you sitting on the toilet with a cat on it?");
  S.cat = "floor"; sfx.meow();
  say("You scoop up Mr. Whiskers and set him on the floor. Mrrrow. He gives you a look of pure betrayal.");
}

function sitToilet() {
  if (S.seat === "toilet") return say("You're already on the throne.");
  if (S.pos !== "bath") return say(S.doorOpen ? "The toilet is in the bathroom. You'll have to go in there first." : "The toilet is in the bathroom. The door's closed.");
  if (S.cat === "lid") {
    S.seat = "toilet"; walkTo("toilet");
    return endWith("catastrophe", S.light ? "You sit down right on top of Mr. Whiskers—" : "You sit down in the dark on something warm, fuzzy and VERY angry—");
  }
  S.seat = "toilet"; walkTo("toilet");
  if (!S.lidUp) return say("You sit down on the closed lid. It's cold. Something about this feels wrong.");
  if (!S.pantsDown) return say("You sit down on the toilet. With your pants on. Hmm.");
  say("You sit down on the toilet. Everything is in position. Ready for launch! 🚀");
}

function standUp() {
  if (S.seat === "couch") { S.seat = null; S.pos = "room"; return say("You peel yourself off the couch. Your gut sloshes like a water balloon."); }
  if (S.seat === "toilet") {
    if (S.legsAsleep) return endWith("pins", "You try to stand up. Your legs feel like two bags of fizzy soda—");
    S.seat = null; walkTo("bath");
    say(S.pantsDown ? "You stand up. Your pants are still around your ankles. Careful now..." : "You stand up.");
    return checkDone();
  }
  say(pick(["You're already standing. Standing very tensely.", "You stand up straighter. It doesn't help."]));
}

function pantsDown() {
  if (S.pantsDown) return say("They're already down around your ankles. Breezy.");
  if (S.belt) return say("You tug at your pants. They won't budge — your belt is buckled tight!");
  S.pantsDown = true; sfx.zip();
  if (S.seat === "toilet") return say("You wiggle your pants down while sitting. Impressive technique.");
  if (S.pos === "bath") return say("Pants down! Now we're getting somewhere.");
  if (S.seat === "couch") return say("You pull your pants down... on the couch. Interesting choice.");
  say(`You drop your pants... right here in the ${PLACE[S.pos]}. Bold strategy.`);
}
function pantsUp() {
  if (!S.pantsDown) return say("Your pants are already up.");
  if (S.pooped && !S.wipes) { S.pantsDown = false; return endWith("stripes", "You pull your pants up. Hold on... did you WIPE?"); }
  S.pantsDown = false; sfx.zip();
  say(S.pooped ? "You pull your pants up. Looking sharp." : "You pull your pants back up. You're making this harder for yourself.");
  checkDone();
}
function unbuckle() {
  if (!S.belt) return say("Your belt's already undone.");
  if (S.pantsDown) return say("Your belt is around your ankles with your pants.");
  S.belt = false; sfx.click();
  say("Click-clack. Belt unbuckled. Your pants are free.");
}
function buckle() {
  if (S.belt) return say("Your belt is already buckled.");
  if (S.pantsDown) return say("Your pants are down. Buckling them now would be... weird.");
  S.belt = true; sfx.click();
  say("You buckle your belt again. Neat and tidy.");
}

function openCabinet() {
  if (!needBath("cabinet")) return;
  if (!needLight()) return;
  S.cabinetOpen = true; sfx.creak();
  say(S.spare ? "You open the cabinet under the sink. Inside: a plunger, a rubber duck, and one glorious spare roll of toilet paper. 🧻" : "Inside: a plunger and a rubber duck. Squeak.");
}
function getRoll() {
  if (!needBath("toilet paper")) return;
  if (!needLight()) return;
  if (S.roll === "full") return say("There's already a full roll on the holder.");
  if (!S.spare) return say("There are no more rolls. Not one.");
  S.cabinetOpen = true; S.spare = false; S.roll = "full"; sfx.ding();
  say(S.seat === "toilet"
    ? "You lean waaaay over, open the cabinet under the sink, grab a fresh roll and pop it on the holder. Crisis averted. 🧻"
    : "You open the cabinet under the sink, grab a fresh roll and pop it on the holder. Crisis averted. 🧻");
}

function wipe(m) {
  if (!S.pooped) return say("Wipe what? You haven't even gone yet!");
  if (S.pos !== "bath") return say("Not out here!");
  if (!S.pantsDown) return say("Your pants are already up. Little late for that.");
  const alt = m.match(/\b(sock|socks|magazine|towel|curtain|hand|hands|cat|duck|leaf|money|homework)\b/);
  if (alt) {
    const w = alt[1];
    if (w === "hand" || w === "hands") return say("ABSOLUTELY NOT. Find some paper!");
    if (w === "cat") return say("Mr. Whiskers would like a word with you. The word is NO.");
    if (w === "duck") return say("The rubber duck squeaks in horror. No.");
    if (w === "homework") { S.wipes++; S.wad++; return say("You use your homework. \"The toilet ate my homework\" — your teacher will never believe it."); }
    if (w === "magazine") { S.wipes++; S.wad++; return say("You tear a page out of Squirrel Monthly. Glossy. Not ideal. But it counts."); }
    S.wipes++; S.wad++;
    return say(w.startsWith("sock") ? "You sacrifice a sock. A true hero. RIP sock. 🧦" : `You use the ${w}. Nobody can ever, EVER know about this.`);
  }
  if (S.roll === "empty") return say("You reach for the toilet paper... and find an empty cardboard tube. NOOOOO. 😱 (Is there a spare roll somewhere?)");
  if (/\b(whole|lots|alot|lot|entire|tons|bunch|wad|mountain|all|half|more paper|so much)\b/.test(m)) {
    S.wipes++; S.wad += 6;
    return say("You wrap half the roll around your hand like a boxing glove. Very clean. VERY much paper in that toilet now.");
  }
  S.wipes++; S.wad++;
  if (S.flushed) { S.flushed = false; }
  sfx.key();
  say(["Wipe. Good start.", "Wipe. Squeaky clean! ✨", "Wipe. Extra, extra clean. Very thorough.", "Wipe. Uh... that's a LOT of paper in the toilet now."][Math.min(3, S.wipes - 1)]);
}

function flush() {
  if (S.pos !== "bath") return say("You can't flush the toilet from out here.");
  if (S.wad >= 4) {
    sfx.flush();
    return endWith("flood", "You flush. The water swirls... and swirls... and RISES. And RISES—", 2600);
  }
  sfx.flush();
  if (!S.pooped) {
    S.gut = Math.min(99, S.gut + 2);
    return say("WHOOSH! You flush for good luck. Your gut is not impressed by the demonstration.");
  }
  if (S.flushed) return say("WHOOSH! Just to be sure.");
  S.flushed = true;
  say("WHOOSH! Bye-bye! 👋");
  checkDone();
}

function wash() {
  if (S.pos !== "bath") return say("The sink is in the bathroom.");
  if (S.seat === "toilet") return say("You can't reach the sink from the throne. Stand up first.");
  if (S.pantsDown) { S.facing = -1; return endWith("faceplant", "You shuffle toward the sink with your pants around your ankles and—"); }
  if (!needLight()) return;
  sfx.water();
  if (!S.pooped) { S.gut = Math.min(99, S.gut + 4); return say("You wash your hands. Very hygienic! Also NOT the most urgent thing right now."); }
  S.washed = true;
  say("Scrub scrub scrub. Soap, warm water, twenty seconds. Your hands sparkle. ✨");
  checkDone();
}

function checkDone() {
  if (S.ended || !S.pooped) return;
  if (S.wipes && S.flushed && !S.pantsDown && S.washed && S.seat !== "toilet") {
    S.pose = "cheer";
    const game = S;
    setTimeout(() => S === game && end("throne"), 400);
  }
}

function read() {
  if (S.seat === "toilet") {
    if (S.pooped) {
      S.legsAsleep = true;
      return say("You grab Squirrel Monthly and read it cover to cover. Fascinating! ...You can't feel your legs anymore.");
    }
    S.gut = Math.min(99, S.gut + 15);
    return say("You get SO into an article about squirrels that you forget why you're here. Your gut reminds you. Loudly.");
  }
  if (S.pos === "bath") { S.gut = Math.min(99, S.gut + 6); return say("You flip through Squirrel Monthly. \"Top 10 Acorns of the Year.\" Gripping. But not the time!"); }
  say("There's a magazine basket in the bathroom. Out here there's just a TV guide from 2009.");
}

// ---------------------------------------------------------------- doors

function openDoor() {
  if (S.doorOpen) return say(S.pos === "bath" ? "The door's open. Everyone can see you. Maybe that's fine?" : "The bathroom door is already open. GO GO GO!");
  if (!pantsCheck()) return;
  if (!getUp()) return;
  S.doorOpen = true; S.pos = "door";
  walkTo("door", () => sfx.creak());
  say(S.light ? "You yank open the bathroom door." : "You yank open the bathroom door. It's dark in there.");
}
function closeDoor() {
  if (!S.doorOpen) return say("It's already closed.");
  if (S.pos === "bath") return say("You go to close the door, then decide to leave it open a crack. Just in case you need to escape.");
  S.doorOpen = false; sfx.creak();
  say("You close the bathroom door. Now it's between you and the toilet again. Good job?");
}
function frontDoor() {
  if (S.pos === "bath") return say("The front door is all the way across the house.");
  if (!pantsCheck()) return;
  if (!getUp()) return;
  S.pos = "room";
  if (S.pizzaHere) {
    walkTo("front");
    S.facing = -1;
    return endWith("pizza", "You open the front door. The pizza guy smiles. The smell of hot pepperoni hits your nose and—");
  }
  walkTo("front", () => { S.frontDoor = "open"; sfx.creak(); setTimeout(() => S.frontDoor === "open" && !S.ended && (S.frontDoor = "closed"), 1500); });
  say("You open the front door. Cold night air. Nobody's there. Somewhere above the neighbor's shed, something hums.");
}

// ---------------------------------------------------------------- the silly stuff

function lookWindow() {
  S.ufoSeen = true;
  say("You peek out the window. A flying saucer is hovering over the neighbor's shed, blinking its lights. Huh. 🛸");
}

function flashLights() {
  if (S.pos !== "bath" && !S.doorOpen) return say("The light switch is inside the bathroom, and the door's closed.");
  if (S.pooped) { sfx.click(); return say("You flick the lights on and off. Disco bathroom! 🪩"); }
  if (S.pos !== "bath" && S.pos !== "door") { if (!pantsCheck()) return; if (!getUp()) return; S.pos = "door"; walkTo("door"); }
  S.light = true; S.flicks = 6; sfx.click();
  say("You flick the light on, off, on, off, on, off... like a lighthouse. Outside, the UFO blinks right back at you. Uh oh.");
  end("ufo", 2400);
}

function signalUFO(how) {
  if (S.pooped) return say("The UFO blinks politely at you. It seems to have lost interest now that you're relieved.");
  if (how === "wave" && S.pos === "bath" && !S.ufoSeen) return say("You wave at... the towel. The towel does not wave back.");
  say(how === "wave" ? "You wave at the UFO. The UFO... waves back?! A green beam blasts through the ceiling—" : "\"Take me to your toilet!\" you shout at the sky. Something up there answers—");
  end("ufo", 2400);
}

function callPolice() {
  if (S.policeAt) return say("Help is already on the way. Lots of it.");
  sfx.phone();
  say("📞 \"911, what's your emergency?\" \"It's a CODE BROWN!\" \"...Sending everyone we've got.\"");
  S.policeAt = S.time + 5;
}
function scream() {
  sfx.thump();
  say("\"AAAAAAAAHHHHHHHH!\" Next door, a neighbor looks up from their dinner and picks up their phone...");
  if (!S.policeAt) S.policeAt = S.time + 9;
}
function orderPizza() {
  if (S.pizzaAt || S.pizzaHere) return say("Your pizza is already on the way. Patience. (Ha.)");
  sfx.phone();
  say("📞 You order a large pepperoni. \"It'll be there in ten seconds or it's free!\"");
  S.pizzaAt = S.time + 10;
}
function callMom() {
  sfx.phone();
  S.mom++;
  S.gut = Math.min(99, S.gut + 10);
  say(pick([
    "📞 Mom picks up! \"Sweetie! Did I tell you about Aunt Linda's new kayak?\" She tells you. In great detail. Precious seconds tick by.",
    "📞 \"Hi honey! Are you eating enough vegetables?\" ...You don't want to talk about eating right now.",
    "📞 Mom: \"Oh good, you called! I need help with my printer.\" NOT NOW, MOM.",
  ]));
}

function clench() {
  if (S.pooped) return say("You clench out of habit. There's nothing left to hold!");
  S.clench++;
  if (S.clench >= 4) return endWith("clench", "You clench one more time. Harder than ever. Something goes PING—");
  S.gut = Math.max(0, S.gut - 12); S.shake = 0.3;
  say([
    "You clench with the strength of a thousand suns. The pressure backs off... a little. 😤",
    "CLENCH! Your face turns red. It's working... for now.",
    "CLENCH!!! Something feels... strained. You probably shouldn't do that again.",
  ][S.clench - 1]);
}

function fart() {
  if (S.pooped) { sfx.fart(0.4, 150, 0.2); return say("Pfffft. Totally safe now. Victory toot!"); }
  const risk = 0.3 + S.gut / 160;
  if (Math.random() < risk) return endWith("fart", "You try to let out a teeny tiny toot—");
  sfx.fart(0.35, 150, 0.2);
  S.gut = Math.max(0, S.gut - 6);
  say("Pfffft. ...Phew. Just air. A teeny bit of relief. (Don't push your luck.)");
}

function pray() {
  if (S.prayed) return say("The Poop Gods have already heard you. They're very busy.");
  S.prayed = true;
  S.gut = Math.max(0, S.gut - 6);
  say("You close your eyes and take a deep breath. A strange calm washes over you. For now.");
}

function magic() {
  if (S.magic || S.pooped) return say("Nothing happens. The magic only works once.");
  S.magic = true;
  sfx.magic();
  S.pos = "bath"; S.seat = "toilet"; S.doorOpen = true; S.light = true; S.lidUp = true; S.cat = "floor";
  S.belt = false; S.pantsDown = true; S.heroX = SPOT.toilet; S.targetX = SPOT.toilet;
  bubble("✨ POOF ✨", 1.6);
  say("✨ A puff of glitter! You are suddenly sitting on the toilet, lid up, pants down, light on. Magic is real!");
}

function eat() {
  if (S.pos === "bath") return say("The taco is out in the living room. Probably for the best.");
  if (S.pooped) return say("You're too busy feeling relieved to eat.");
  if (!getUp()) return;
  endWith("taco", "You grab the leftover taco and shove the whole thing in your mouth. Your gut makes a noise like a jet engine—");
}

function playGame() {
  if (S.pos === "bath") return say("Your controller is out on the couch.");
  if (S.pooped) return say("You can play later. Finish up first!");
  if (S.pantsDown && S.seat !== "couch") { if (!pantsCheck()) return; }
  S.seat = "couch"; S.pos = "couch"; walkTo("couch"); S.holding = "controller"; S.tv = true;
  endWith("gamer", "You grab the controller. Just one quick level. Just one. Just—");
}

function watchTV(on) {
  if (S.pos === "bath") return say("The TV is in the living room.");
  if (on === false) { S.tv = false; sfx.click(); return say("You turn the TV off."); }
  S.tv = true; sfx.click();
  S.gut = Math.min(99, S.gut + 4);
  say("📺 BREAKING NEWS: \"Strange lights spotted over town! Experts are baffled!\" ...Neat. Your gut is also baffled.");
}

function sleep() {
  if (S.pooped && S.seat === "toilet") { S.legsAsleep = true; return say("You take a little nap on the toilet. Zzz... Your legs fell asleep too."); }
  if (S.pooped) return say("You're too relieved to sleep.");
  S.pose = null;
  endWith("dream", "You close your eyes for just a second... zzzzz...", 3000);
}

function look(m) {
  const what = m.replace(/^(look|examine|inspect|check|search|view|l|peek|see|watch|study|stare)\s*(at|in|into|out|outside|around|under|inside|through|on)?\s*/, "").trim();
  if (!what || what === "around" || what === "room") return describe();
  if (/window|outside|sky|ufo|alien|saucer/.test(what)) return S.pos === "bath" ? say("There's no window in the bathroom. Just you and your problems.") : lookWindow();
  if (/mirror|myself|me|self/.test(what)) {
    if (/mirror/.test(what) && S.pos !== "bath") return say("The mirror's in the bathroom.");
    return say(S.pooped ? "You look relieved. Glowing, even. ✨" : S.gut > 60 ? "A sweaty, slightly green face stares back. HURRY." : "You look like someone who needs a bathroom. Soon.");
  }
  if (/cat|whiskers|kitty/.test(what)) return say(S.cat === "lid" ? "Mr. Whiskers, your orange cat, is fast asleep on the toilet lid. He loves it there. Of course he does." : "Mr. Whiskers is sitting on the floor, staring at you. Judging.");
  if (/taco|table|food/.test(what)) return say("A leftover taco from Taco Tuesday. The REASON you're in this mess. It stares back at you.");
  if (/tv|television/.test(what)) return say(S.tv ? "The news is on. Something about strange lights in the sky." : "The TV is off. Your controller is lying next to the taco.");
  if (/toilet|lid|seat/.test(what)) return S.pos !== "bath" ? say("The toilet is in the bathroom, behind that door.") : !S.light ? say("It's too dark to see.") : say(`The toilet. Lid ${S.lidUp ? "UP" : "down"}${S.cat === "lid" ? ", with a sleeping cat on top" : ""}.`);
  if (/paper|roll|tp|holder/.test(what)) return S.pos !== "bath" ? say("The toilet paper is in the bathroom.") : !S.light ? say("Too dark to see.") : say(S.roll === "full" ? "A fresh, fluffy roll. Beautiful." : "The toilet paper holder has... just an empty cardboard tube. Uh oh.");
  if (/cabinet|cupboard|sink|under/.test(what)) return S.pos !== "bath" ? say("The sink is in the bathroom.") : !S.light ? say("Too dark to see.") : openCabinet();
  if (/magazine|basket/.test(what)) return say("Squirrel Monthly. This issue: \"Acorns: Friend or Foe?\"");
  if (/door/.test(what)) return say(S.doorOpen ? "The bathroom door is open." : "The bathroom door is closed. It has a little toilet sign on it. It calls to you.");
  if (/pants|belt/.test(what)) return say(S.pantsDown ? "Your pants are around your ankles." : S.belt ? "Your pants, held up by a VERY tightly buckled belt." : "Your pants. Belt's unbuckled.");
  if (/couch|sofa/.test(what)) return say("The couch. Comfy, squishy, and NOT a toilet.");
  if (/light|switch|bulb/.test(what)) return say("The bathroom light switch is just inside the bathroom door.");
  if (/poop|it/.test(what)) return say(S.pooped ? "Don't look at it! Flush it!" : "It's still inside you. Hopefully.");
  say(`You look at the ${what}. It's not helping.`);
}

function describe() {
  if (S.pos === "bath") {
    if (!S.light) return say("It's pitch black in the bathroom. You can hear soft purring. There's a light switch somewhere by the door.");
    const lid = S.lidUp ? "lid UP" : "lid down";
    const cat = S.cat === "lid" ? ", with Mr. Whiskers asleep on it" : "";
    const roll = S.roll === "full" ? "a fresh roll of toilet paper" : "an EMPTY toilet paper roll (just a sad tube)";
    return say(`The bathroom. The toilet (${lid}${cat}), a sink with a cabinet underneath, a mirror, ${roll}, and a basket of magazines.${S.cat === "floor" ? " Mr. Whiskers watches from the floor." : ""}`);
  }
  const where = S.pos === "door" ? "You're standing at the bathroom door." : S.seat === "couch" ? "You're sitting on the couch in the living room." : "You're in the living room.";
  say(`${where} A leftover taco sits on the coffee table, next to your game controller. The TV is ${S.tv ? "on" : "off"}. Something blinks in the sky outside the window. The bathroom door is ${S.doorOpen ? "OPEN" : "closed"}.`);
}

function hint() {
  let h;
  if (!S.pooped) {
    if (S.pantsDown && S.pos !== "bath") h = "Uh oh, your pants are down out here. Pull them up before you walk anywhere! (Or maybe... waddle?)";
    else if (S.seat === "couch") h = "Get off the couch and head for the bathroom.";
    else if (!S.doorOpen) h = "The bathroom door is closed. Open it!";
    else if (S.pos !== "bath") h = "Go into the bathroom.";
    else if (!S.light) h = "It's dark. Turn on the light.";
    else if (S.cat === "lid") h = "Mr. Whiskers is asleep on the toilet lid. Move the cat.";
    else if (!S.lidUp && S.seat !== "toilet") h = "Lift the toilet lid.";
    else if (!S.lidUp) h = "You're sitting on a closed lid! Stand up and lift it.";
    else if (S.belt) h = "Your belt is still buckled. Unbuckle it.";
    else if (!S.pantsDown) h = "Pants down!";
    else if (S.seat !== "toilet") h = "Sit on the toilet.";
    else h = "Everything's ready. POOP!";
  } else {
    if (S.seat === "toilet" && S.legsAsleep) h = "Your legs are asleep... careful getting up. Maybe there's no way to save this one.";
    else if (!S.wipes) h = S.roll === "empty" ? "The roll is empty. Is there a spare in the cabinet under the sink?" : "Wipe!";
    else if (!S.flushed) h = "Flush the toilet.";
    else if (S.seat === "toilet") h = "Stand up.";
    else if (S.pantsDown) h = "Pull your pants up.";
    else if (!S.washed) h = "Wash your hands.";
    else h = "You did everything. Walk out of here a hero.";
  }
  say("💡 " + h);
}

// ---------------------------------------------------------------- the parser

function clean(s) {
  return s.toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9#\s]/g, " ")
    .replace(/\b(the|a|an|my|your|some|please|now|quickly|quick|fast|just|really|then|immediately|very)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const BATHWORDS = "bathroom|toilet|restroom|loo|washroom|potty|lavatory|bath|wc|throne|john|can|commode|privy";

const RULES = [
  [/\b(shit|fuck|fucking|bitch|damn|asshole|bastard|piss)\b/, () => say("Whoa, language! Kids play this game. (Your gut, however, is swearing loudly.)")],
  [/^(help|hint|hints|\?|what do i do|what now|idk|i dont know)$|\bhint\b/, () => hint()],
  [/^(i|inv|inventory|pockets?|check pockets?|items)$/, () => say(S.pooped ? "Your pockets: a phone, some lint, and a feeling of VICTORY." : "Your pockets: a phone, some lint, and a growing feeling of dread.")],
  [/\b(xyzzy|plugh|abracadabra|alakazam|hocus pocus|bibbidi|bippity|open sesame|expelliarmus|wingardium|magic)\b/, () => magic()],
  [/\b(911|police|cops?|sheriff|swat|fbi)\b/, () => callPolice()],
  [/\bpizza\b/, (m) => (/\b(get|answer|grab|take|eat)\b/.test(m) && S.pizzaHere ? frontDoor() : orderPizza())],
  [/\b(answer|front door|doorbell|porch)\b|\bgo out ?side\b/, () => frontDoor()],
  [/\b(call|phone|text|facetime|ring)\b.*\b(mom|mum|mother|dad|father|grandma|grandpa|nana|friend|aunt|uncle|someone|anybody|anyone)\b/, () => callMom()],
  [/\b(scream|yell|shout|holler|help me|call for help|cry for help|aaa+h*)\b/, () => scream()],
  [/\b(beam me up|abduct|call (the )?aliens?|contact|signal|summon)\b/, () => signalUFO("call")],
  [/\b(flash|blink|flicker|strobe)\b/, () => flashLights()],
  [/\bwave\b/, () => signalUFO("wave")],
  [/\b(ufo|alien|aliens|saucer|spaceship|window)\b/, (m) => (/\bopen\b/.test(m) ? say(S.pos === "bath" ? "No window in here." : "You open the window. Cold air. The UFO hums a little closer. You close it again.") : look("look " + m))],
  [/^(look|l|look around|examine|where am i|describe)$/, () => describe()],
  [/^(look|examine|inspect|check|search|view|peek|see|study|stare)\b/, (m) => (/\b(tv|television)\b/.test(m) && /\bwatch\b/.test(m) ? watchTV() : look(m))],
  [/\b(light|lights|lightswitch|switch|lamp|bulb)\b/, (m) => setLight(/\boff\b/.test(m) ? false : /\bon\b/.test(m) ? true : undefined)],
  [/\b(cat|kitty|kitten|whiskers|mr whiskers)\b/, (m) => {
    if (/\b(sit|squat)\b/.test(m)) return catAction("sit");
    if (/\b(pet|stroke|scratch|cuddle|hug|kiss|snuggle|love|boop|tickle|rub)\b/.test(m)) return catAction("pet");
    if (/\b(kick|punch|hit|throw|yell|toss|smack|slap)\b/.test(m)) return catAction("kick");
    if (/\b(talk|ask|tell|say|beg|please)\b/.test(m)) return catAction("talk");
    if (/\b(wipe|use)\b/.test(m)) return wipe("cat");
    if (/\b(eat|lick)\b/.test(m)) return say("What is WRONG with you?!");
    if (/\b(feed|treat|food)\b/.test(m)) return say("You don't have any cat treats. You only have a taco, and that's a terrible idea for everyone.");
    return catAction("move");
  }],
  [/\b(lid|cover)\b|\b(lift|raise|open|flip|put up|lower)\b.*\b(seat|toilet)\b/, (m) => (/\b(close|shut|lower|down|put down)\b/.test(m) ? closeLid() : liftLid())],
  [/\b(unbuckle|unbelt|unfasten)\b|\b(undo|loosen|open|remove|take off|unclip|release)\b.*\b(belt|buckle)\b|^belt$/, () => unbuckle()],
  [/\b(buckle|fasten|tighten|do up)\b.*\bbelt\b|^buckle$/, () => buckle()],
  [/\b(cabinet|cupboard|drawer|under sink|closet|vanity)\b/, (m) => (/\b(roll|paper|tp)\b/.test(m) ? getRoll() : openCabinet())],
  [/\b(get|grab|take|replace|change|new|refill|reload|fetch|find|put|swap|restock)\b.*\b(roll|toilet paper|paper|tp)\b|\b(spare|new) (roll|paper|tp)\b/, () => getRoll()],
  [/\b(wipe|wiping)\b|\bclean (myself|butt|bum|bottom|up|ass|behind|tush)\b|\buse (toilet paper|paper|tp|sock|socks|magazine|towel|curtain|homework)\b/, (m) => wipe(m)],
  [/\b(flush|flushes|flushing)\b|\b(pull|push|press|hit) (handle|lever)\b/, () => flush()],
  [/\b(wash|rinse|scrub|soap|sanitize|sanitise|sanitizer)\b|\buse sink\b|\bclean (hands?|paws|fingers)\b/, () => wash()],
  [/\b(clench|hold it|hold on|hold in|hold it in|tighten|squeeze cheeks|kegel|cross legs|cross my legs|suck it in|resist|keep it in|hold)\b/, () => clench()],
  [/\b(pants|trousers|jeans|shorts|undies|underwear|britches|trunks|bottoms|overalls|leggings|boxers|briefs|clothes)\b|\b(unzip|undress|strip|disrobe)\b|^(pull|drop|take) (them|it) (down|off|up)$/, (m) => {
    if (/\b(up|on|raise|hike|lift|put back|back on|dress|zip up)\b/.test(m) && !/\b(off|down)\b/.test(m)) return pantsUp();
    return pantsDown();
  }],
  [/\b(read|magazine|book|comic|newspaper|squirrel)\b/, () => read()],
  [/\b(taco|eat|snack|food|chili|burrito|hungry|munch|nom)\b/, () => eat()],
  [/\b(tv|television|news|cartoons?|channel|remote)\b/, (m) => watchTV(/\boff\b/.test(m) ? false : true)],
  [/\b(play|game|games|gaming|video ?games?|controller|xbox|playstation|ps5|nintendo|fortnite|minecraft|roblox|mario)\b/, () => playGame()],
  [/\b(fart|toot|pass gas|passgas|gas|break wind|trump|poot|tooted|farts)\b/, () => fart()],
  [/\b(dance|boogie|twerk|floss|moonwalk|disco|breakdance|shimmy|groove|wiggle)\b/, () => endWith("dance", "You bust out your best dance moves. Left, right, spin, and a big finish—")],
  [/\b(jump|hop|leap|bounce|trampoline|skip|cartwheel)\b/, () => endWith("bounce", "You jump as high as you can. Up... up... and DOWN—")],
  [/\b(sneeze|achoo|pepper|tickle nose|sniff pepper)\b/, () => endWith("sneeze", "Your nose tickles... ah... AH... AHHH...")],
  [/\b(laugh|joke|giggle|funny|knock knock|lol|haha+|hehe+|chuckle)\b/, () => endWith("joke", "You think of the funniest joke ever: \"Why did the toilet paper roll down the hill? To get to the BOTTOM!\" HAHAHA—")],
  [/\b(sleep|nap|rest|snooze|lie down|lay down|zzz|bed)\b/, () => sleep()],
  [/\b(quit|give up|surrender|let it happen|accept fate|i give up|white flag)\b/, () => endWith("quit", "You sigh. You stop fighting. You let it happen—")],
  [/\b(pray|meditate|breathe|deep breath|calm down|relax|zen|om)\b/, (m) => (/\brelax\b/.test(m) && S.seat === "toilet" ? doPoop(false) : pray())],
  [/\b(open|unlock|enter)\b.*\bdoor\b|^open$|^open door$/, () => (S.pos === "bath" ? say("You're already in here.") : openDoor())],
  [/\b(close|shut|lock|slam)\b.*\bdoor\b|^(close|shut|lock)$/, (m) => (/\block\b/.test(m) && S.pos === "bath" ? say("Click. Door locked. Privacy achieved. (Hope nobody needs to break it down...)") : closeDoor())],
  [/\b(push|pull|kick|bash|ram)\b.*\bdoor\b/, () => (S.pos === "bath" ? say("You're already in here.") : openDoor())],
  [/\bknock\b/, () => say("Knock knock. Who's there? Nobody. It's your own bathroom. GO IN.")],
  [/\b(crawl)\b/, (m) => moveCmd(m, "crawl")],
  [/\b(waddle|shuffle|penguin|scoot|inch)\b/, (m) => moveCmd(m, "waddle")],
  [/\b(run|sprint|dash|rush|hurry|race|bolt|zoom|charge)\b/, (m) => moveCmd(m, "run")],
  [new RegExp(`\\b(go|walk|move|head|step|get|come|stroll|march|enter|return)\\b.*\\b(to|into|in|inside|toward|towards|back)\\b.*\\b(${BATHWORDS}|couch|sofa|living room|lounge|tv|door|hallway|hall)\\b`), (m) => moveCmd(m, "walk")],
  [/\buse (toilet|potty|bathroom|restroom|loo)\b/, () => (S.seat === "toilet" ? doPoop(false) : S.pos === "bath" ? sitToilet() : goBath("walk"))],
  [/\b(poop|poo|pooping|poops|crap|dump|deuce|number two|number 2|#2|no 2|go potty|potty|business|bm|unload|let it go|let it out|let it rip|let go|relieve|push|squeeze|drop it|release|doodoo|doo doo|caca|go poop|take a dump|lay an egg)\b/, () => doPoop(false)],
  [/\b(sit|squat|perch|plop|park|seat)\b/, (m) => {
    if (/\b(floor|ground)\b/.test(m)) return say("You sit on the floor. That doesn't help anyone.");
    if (/\b(couch|sofa)\b/.test(m)) return S.pos === "bath" ? say("The couch is in the other room.") : goRoom("walk", true);
    if (S.pos === "bath") return sitToilet();
    if (/\b(toilet|potty|throne)\b/.test(m)) return say("The toilet is in the bathroom!");
    if (S.seat === "couch") return say("You're already sitting on the couch. That's the problem.");
    if (S.pos === "room") return goRoom("walk", true);
    say("There's nothing to sit on here. Except the floor, and that's a terrible idea.");
  }],
  [/\b(stand|get up|rise|get off|stand up|up|arise)\b/, () => standUp()],
  [/\b(leave|exit|out|go back|get out|walk out)\b/, (m) => (S.pos === "bath" ? goRoom(/\b(crawl)\b/.test(m) ? "crawl" : "walk") : say("Leave? The bathroom is the only place you need to be."))],
  [/\b(go|walk|move|head|enter|step|stroll|march|in|inside|get in)\b/, (m) => moveCmd(m, "walk")],
  [new RegExp(`^(${BATHWORDS})$`), () => goBath("walk")],
  [/\b(wait|z|chill|nothing|idle)\b/, () => { S.gut = Math.min(99, S.gut + 6); say("You wait. Your gut doesn't."); }],
  [/\b(cry|sob|weep|whimper)\b/, () => say("A single tear rolls down your cheek. It doesn't help. But it's a nice moment.")],
  [/\b(sing|whistle|hum)\b/, () => say("🎵 Ninety-nine rolls of TP on the wall... 🎵 Not now!")],
  [/\b(kiss|lick|hug|smell|sniff)\b/, () => say("You sniff the air. It smells like danger. And taco.")],
  [/\b(kick|punch|hit|fight|kill|die|smash|break|destroy)\b/, () => say("Violence is not the answer. The toilet is the answer.")],
  [/^(hi|hello|hey|yo|sup|howdy|hiya)\b/, () => say("Hi! Lovely to meet you. Now PLEASE focus.")],
  [/\b(dog|puppy)\b/, () => say("You don't have a dog. You have a cat. He's in the bathroom, sitting somewhere inconvenient.")],
  [/\b(plunger|duck|rubber duck)\b/, () => (S.pos === "bath" && S.cabinetOpen ? say("Squeak! Fun, but not helpful.") : say("Those are in the cabinet under the bathroom sink."))],
  [/\b(shoes|shirt|jacket|hat|socks|sweater|hoodie|cape|crown|glasses)\b/, () => say("That's not the piece of clothing that's in the way.")],
  [/\b(mirror)\b/, (m) => look("look mirror")],
];

function moveCmd(m, style) {
  if (S.pos === "bath" && /\b(toilet|potty|throne|commode)\b/.test(m)) return sitToilet();
  if (new RegExp(`\\b(${BATHWORDS}|in|inside|door|hallway|hall)\\b`).test(m) && !/\b(couch|sofa|living room|lounge)\b/.test(m)) {
    if (/\bdoor\b/.test(m) && !S.doorOpen && S.pos !== "door") {
      if (!pantsCheck(style)) return;
      if (!getUp()) return;
      travel(style);
      S.pos = "door"; walkTo("door");
      return say("You hurry over to the bathroom door. It's closed.");
    }
    return goBath(style);
  }
  if (/\b(couch|sofa|living room|lounge|tv|out|back)\b/.test(m)) return goRoom(style, /\b(couch|sofa)\b/.test(m));
  // no destination given: the only place anyone wants to go is the bathroom
  if (S.pos === "bath") return say(S.pooped ? "Where to? (Try: leave)" : "You pace around the bathroom. The toilet watches you.");
  goBath(style);
}

const UNKNOWN = [
  "Your brain can't process \"%s\" right now. It's busy holding things in.",
  "\"%s\"? That's not going to help. Probably.",
  "Nope. \"%s\" isn't a thing you can do right now. Try something else, FAST!",
  "You think about \"%s\". Your gut gurgles impatiently.",
  "\"%s\"... Interesting idea. Wrong idea, but interesting. (Stuck? Type hint.)",
];

function act(raw) {
  const m = clean(raw);
  if (!m) return;
  for (const [re, fn] of RULES) {
    if (re.test(m)) { fn(m); return; }
  }
  say(pick(UNKNOWN).replace("%s", raw.trim().slice(0, 40)));
}

// ---------------------------------------------------------------- loop

const ALERTS = [
  [35, "🌋 A rumble. Your gut says: \"Soon.\"", "*gurgle*"],
  [60, "⚠️ Gurgle-gurgle-BLORP. That one had words in it.", "*BLORP*"],
  [80, "🚨 RED ALERT! Your butt has started a countdown!", "uh oh"],
  [92, "😱 IT'S COMING! IT'S COMING!!!", "!!!"],
];

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const live = playing && !S.ended && !document.hidden;
  if (live) {
    S.time += dt;
    if (!S.pooped) {
      S.gut += (dt * 100) / GUT_SECONDS;
      const a = ALERTS[S.alert];
      if (a && S.gut >= a[0]) {
        S.alert++;
        say(a[1]); bubble(a[2], 1.4, "shout");
        sfx.rumble(0.6 + S.alert * 0.15); S.shake = 0.4 + S.alert * 0.15;
      }
      if (S.gut > 75) {
        S.beat -= dt;
        if (S.beat <= 0) { sfx.thump(); S.beat = S.gut > 90 ? 0.5 : 0.85; }
      }
      if (S.gut >= 100) { S.gut = 100; doPoop(true); }
    }
    if (S.policeAt && S.time >= S.policeAt && !S.ended) {
      S.policeAt = Infinity;
      if (!S.pooped) {
        sfx.siren();
        endWith("police", "🚨 WEE-OO WEE-OO! The front door SLAMS open! \"POLICE! NOBODY MOVE!\"—", 2400);
      } else {
        sfx.siren();
        say("🚨 The police burst in, see that everything is fine, and slowly back out. That was awkward.");
      }
    }
    if (S.pizzaAt && S.time >= S.pizzaAt && !S.pizzaHere && !S.ended) {
      S.pizzaAt = 0; S.pizzaHere = true; S.pizzaGone = S.time + 15;
      sfx.doorbell();
      say("🔔 DING DONG! \"Pizzaaaa!\" Someone is at the front door.");
    }
    if (S.pizzaHere && S.time >= S.pizzaGone && !S.ended) {
      S.pizzaHere = false;
      say("Through the window, you see the pizza guy shrug and eat your pizza on the porch.");
    }
  }
  {
    if (S.heroX !== S.targetX) {
      const d = S.targetX - S.heroX;
      const step = Math.sign(d) * Math.min(Math.abs(d), WALK * dt * (S.pantsDown ? 0.4 : 1));
      S.heroX += step; S.facing = Math.sign(d) || S.facing; S.walking = true;
      if (S.heroX === S.targetX) {
        S.walking = false;
        const cb = S.onArrive; S.onArrive = null;
        cb && cb();
      }
    } else S.walking = false;
  }
  S.shake = Math.max(0, S.shake - dt * 1.5);
  S.fxT += dt;
  draw(ctx, S, now / 1000, hero);
  updateGut();
  requestAnimationFrame(frame);
}

const gutFill = $("#gutFill"), gutFace = $("#gutFace"), gutLabel = $("#gutLabel");
function updateGut() {
  const g = S.pooped ? 0 : S.gut;
  gutFill.style.width = g.toFixed(1) + "%";
  gutFill.style.background = g < 40 ? "#7bd389" : g < 65 ? "#ffd23f" : g < 85 ? "#ff9f43" : "#ff4f4f";
  gutFace.textContent = S.ended ? ENDINGS[S.ended].emoji : S.pooped ? "😌" : g < 35 ? "🙂" : g < 60 ? "😬" : g < 80 ? "😰" : "😱";
  gutLabel.textContent = S.pooped ? "RELIEVED" : "GUT PRESSURE";
  gutFill.parentElement.classList.toggle("throb", !S.pooped && g > 80 && !S.ended);
}

function updateTrophy() { $("#trophy").textContent = `🏆 ${found.size}/${ORDER.length}`; }

// ---------------------------------------------------------------- screens

function start() {
  unlock();
  S = fresh();
  logEl.innerHTML = "";
  $("#title").hidden = true;
  $("#ending").hidden = true;
  $("#gallery").hidden = true;
  playing = true;
  say("Uh oh. That third helping of Taco Tuesday was a BIG mistake. 🌮🌮🌮");
  say("Your gut is making noises like a whale choir. The bathroom is right over there. Type what you want to do, and HURRY!");
  setTimeout(() => sfx.rumble(0.6), 300);
  input.value = "";
  input.focus();
}

function openGallery() {
  const grid = $("#g-grid");
  grid.innerHTML = "";
  for (const id of ORDER) {
    const e = ENDINGS[id], got = found.has(id);
    const d = document.createElement("div");
    d.className = "tile " + (got ? e.kind : "locked");
    d.innerHTML = `<div class="te"></div><div class="tt"></div><div class="th"></div>`;
    d.querySelector(".te").textContent = got ? e.emoji : "❓";
    d.querySelector(".tt").textContent = got ? e.title : "???";
    d.querySelector(".th").textContent = got ? KIND_LABEL[e.kind] : "Hint: " + e.hint;
    grid.appendChild(d);
  }
  const best = +localStorage.getItem(BEST);
  $("#g-sum").textContent = `${found.size} of ${ORDER.length} endings found` + (best ? ` · Fastest Throne Master: ${best.toFixed(1)}s` : "");
  $("#gallery").hidden = false;
}

$("#form").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = input.value;
  input.value = "";
  if (!playing) return start();
  if (S.ended) return;
  if (!v.trim()) return;
  unlock();
  sfx.key();
  log("> " + v.trim(), "me");
  act(v);
});
$("#startBtn").addEventListener("click", start);
$("#again").addEventListener("click", start);
$("#e-gallery").addEventListener("click", openGallery);
$("#t-gallery").addEventListener("click", openGallery);
$("#trophy").addEventListener("click", openGallery);
$("#g-close").addEventListener("click", () => { $("#gallery").hidden = true; if (playing && !S.ended) input.focus(); });
$("#hintBtn").addEventListener("click", () => { if (playing && !S.ended) { log("> hint", "me"); hint(); input.focus(); } });
const muteBtn = $("#mute");
const syncMute = () => (muteBtn.textContent = isMuted() ? "🔇" : "🔊");
muteBtn.addEventListener("click", () => { setMuted(!isMuted()); syncMute(); });
syncMute();
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("#gallery").hidden) { $("#gallery").hidden = true; return; }
  if (e.key === "Enter" && !$("#title").hidden && $("#gallery").hidden) { e.preventDefault(); start(); }
});
canvas.addEventListener("click", () => playing && !S.ended && input.focus());
updateTrophy();
requestAnimationFrame(frame);

// for testing
window.__dpy = { get S() { return S; }, act: (t) => { log("> " + t, "me"); act(t); }, start, found: () => [...found] };
