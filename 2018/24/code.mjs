import { delay, Console } from "../../utility.mjs";

export default class  {
  /**
   * @param {Console} solConsole Solution console.
   * @param {HTMLElement} visContainer Visualization container.
   */
  constructor(solConsole, visContainer) {
    this.isSolving = false;
    this.isStopping = false;
    this.solConsole = typeof solConsole !== "undefined" ? solConsole : new Console();
    this.visContainer = visContainer;
  }
  
 /**
   * Parses the puzzle input.
   * @param {string} input Puzzle input.
   * @returns {{
   * immuneSystem: Army,
   * infection: Army
   * }} Immune system and infection.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let blocks = input.trim().split(/\r?\n\r?\n/).map(e => e.trim().split(/\r?\n/));

    if (blocks.length != 2 || blocks[0].length < 2 || blocks[0][0] != "Immune System:" || blocks[1].length < 2 || blocks[1][0] != "Infection:")
      throw new Error("Invalid input data");

    let armies = blocks.map((block, blockIndex) => {
      let army = new Army(blockIndex == 0 ? "Immune System" : "Infection")
      let groups = block.slice(1).map((line, lineIndex) => {
        let match = line.match(/^(\d+) units? each with (\d+) hit points? (\(((weak|immune) to ([^;\)]+))?(; )?((weak|immune) to ([^;\)]+))?\) )?with an attack that does (\d+) (.+) damage at initiative (\d+)$/);
        if (match == null)
          throw new Error(`Invalid data in block ${blockIndex + 1} line ${lineIndex + 2}`);
        let weaknesses = [], immunities = [];
        if (match[5] == "weak")
          weaknesses.push(...match[6].split(", ").map(e => e.trim())); 
        if (match[9] == "weak")
          weaknesses.push(...match[10].split(", ").map(e => e.trim())); 
        if (match[5] == "immune")
          immunities.push(...match[6].split(", ").map(e => e.trim())); 
        if (match[9] == "immune")
          immunities.push(...match[10].split(", ").map(e => e.trim())); 
        return new Group(army, lineIndex + 1, parseInt(match[1]), parseInt(match[2]), parseInt(match[11]), match[12], parseInt(match[13]), new Set(weaknesses), new Set(immunities));
      });
      army.groups = groups;
      return army;
    });
    let immuneSystem = armies[0], infection = armies[1];

    consoleLine.innerHTML += " done.";
    return {immuneSystem, infection};
  }

  /**
   * Finds the number of units in the winning army (part 1) or the number of units in the immune system with the smallest boost that allows it to win (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of units in the winning army (part 1) or the number of units in the immune system with the smallest boost that allows it to win (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let {immuneSystem, infection} = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let initialImmuneSystem = immuneSystem, initialInfection = infection;
      let minBoostForImmuneSystemToWin;
      let immuneSystemHasWon = false;
      for (let boost = 0; (part == 1 && boost < 1) || (part == 2 && !immuneSystemHasWon); boost++) {
        immuneSystem = initialImmuneSystem.clone();
        infection = initialInfection.clone();
        
        // Boost immune system groups for part 2
        immuneSystem.groups.forEach(e => e.attackDamage += boost);
        if (visualization && part == 2 && minBoostForImmuneSystemToWin != undefined) {
          visConsole.addLine(`Smallest boost that allows the immune system to win: <span class="highlighted">${minBoostForImmuneSystemToWin}</span>.`);
          visConsole.addLine();
        }

        let cycle = false;
        while (immuneSystem.groups.length > 0 && infection.groups.length > 0 && !cycle) {
          let numberOfUnitsBeforeAttack = [...immuneSystem.groups, ...infection.groups].reduce((acc, e) => acc + e.numberOfUnits, 0);

          if (visualization && (part == 1 || minBoostForImmuneSystemToWin != undefined)) {
            for (let army of [immuneSystem, infection]) {
              visConsole.addLine(`${army.name}:`);
              army.groups.forEach(group => visConsole.addLine(`Group ${group.number} contains ${group.numberOfUnits} unit${group.numberOfUnits == 1 ? "" : "s"}`));
            }
            visConsole.addLine();
          }

          // Select targets
          immuneSystem.selectTargets(infection);
          infection.selectTargets(immuneSystem);

          // Attack in order of initiative (decreasing)
          for (let group of [...immuneSystem.groups, ...infection.groups].filter(e => e.target != null).sort((a, b) => b.initiative - a.initiative)) {
            if (group.numberOfUnits > 0) {
              let target = group.target;
              let damage = group.damageTo(target);
              let numberOfUnitsKilled = Math.min(target.numberOfUnits, Math.floor(damage / target.hitPoints));
              target.numberOfUnits -= numberOfUnitsKilled;
              if (visualization && (part == 1 || minBoostForImmuneSystemToWin != undefined))
                visConsole.addLine(`${group.army.name} group ${group.number} attacks defending group ${target.number}, killing ${numberOfUnitsKilled} unit${numberOfUnitsKilled == 1 ? "" : "s"}`);
            }
          }

          if (visualization && (part == 1 || minBoostForImmuneSystemToWin != undefined))
            visConsole.addLine();
          
          // Remove empty groups
          immuneSystem.groups = immuneSystem.groups.filter(e => e.numberOfUnits > 0);
          infection.groups = infection.groups.filter(e => e.numberOfUnits > 0);

          // Check if nothing changed
          if ([...immuneSystem.groups, ...infection.groups].reduce((acc, e) => acc + e.numberOfUnits, 0) == numberOfUnitsBeforeAttack)
            cycle = true;
        }

        if (visualization && (part == 1 || minBoostForImmuneSystemToWin != undefined)) {
          for (let army of [immuneSystem, infection]) {
            visConsole.addLine(`${army.name}:`);
            if (army.groups.length == 0)
              visConsole.addLine("No groups remain.");
            else
              army.groups.forEach(group => visConsole.addLine(`Group ${group.number} contains <span class="strongly-highlighted">${group.numberOfUnits}</span> unit${group.numberOfUnits == 1 ? "" : "s"}`));
          }
          visConsole.addLine();
        }

        if (infection.groups.length == 0 && immuneSystem.groups.length > 0) {
          if (minBoostForImmuneSystemToWin == undefined) {
            minBoostForImmuneSystemToWin = boost;
            boost--;
          }
          else
            immuneSystemHasWon = true;
        }
      }

      return [...immuneSystem.groups, ...infection.groups].reduce((acc, e) => acc + e.numberOfUnits, 0);
    }
    
    finally {
      this.isSolving = false;
    }
  }

  /**
   * Stops solving the puzzle.
   */
  async stopSolving() {
    this.isStopping = true;
    while (this.isSolving)
      await(delay(10));
    this.isStopping = false;
  }
}

/**
 * Puzzle army class.
 */
class Army {
  /**
   * @param {string} name Name.
   */
  constructor(name) {
    /**
     * Name.
     * @type {string}
     */
    this.name = name;
    /**
     * Groups.
     * @type {Group[]}
     */
    this.groups = [];
  }

  /**
   * Selects targets from the groups of the enemy army.
   * @param {Army} enemyArmy Enemy army.
   */
  selectTargets(enemyArmy) {
    let groups = this.groups.slice();
    // Sort groups by effective power and initiative (descending)
    groups.sort((a, b) => a.effectivePower() > b.effectivePower() ? -1 : (a.effectivePower() < b.effectivePower() ? 1 : b.initiative - a.initiative));
    // Select targets
    let targets = enemyArmy.groups.slice();
    groups.forEach(e => e.selectTarget(targets));
  }

  /**
   * Clones the army.
   * @returns {State} Copy of the army.
   */
  clone() {
    let army = new Army(this.name);
    army.groups = this.groups.map(e => e.clone());
    return army;
  }
}

/**
 * Puzzle group class.
 */
class Group {
  /**
   * @param {Army} army Army.
   * @param {number} number Number.
   * @param {number} numberOfUnits Number of units.
   * @param {number} hitPoints Hit points.
   * @param {number} attackDamage Attack damage.
   * @param {string} attackType Attack type.
   * @param {number} initiative Initiative.
   * @param {Set<string>} weaknesses Weaknesses.
   * @param {Set<string>} immunities Immunities.
   */
  constructor(army, number, numberOfUnits, hitPoints, attackDamage, attackType, initiative, weaknesses, immunities) {
    /**
     * Army.
     * @type {Army}
     */
    this.army = army;
    /**
     * Name.
     * @type {number}
     */
    this.number = number;
    /**
     * Number of units.
     * @type {number}
     */
    this.numberOfUnits = numberOfUnits;
    /**
     * Hit points.
     * @type {number}
     */
    this.hitPoints = hitPoints;
    /**
     * Attack damage.
     * @type {number}
     */
    this.attackDamage = attackDamage;
    /**
     * Attack type.
     * @type {string}
     */
    this.attackType = attackType;
    /**
     * Initiative.
     * @type {number}
     */
    this.initiative = initiative;
    /**
     * Weaknesses.
     * @type {Set<string>}
     */
    this.weaknesses = weaknesses;
    /**
     * Immunities.
     * @type {Set<string>}
     */
    this.immunities = immunities;
    /**
     * Target.
     * @type {Group}
     */
    this.target = null;
  }

  /**
   * Calculates the effective power.
   * @returns {number} Effective power.
   */
  effectivePower() {
    return this.numberOfUnits * this.attackDamage;
  }

  /**
   * Calculates damage to target.
   * @param {Group} target Target.
   * @returns {number} Damage.
   */
  damageTo(target) {
    return target.immunities.has(this.attackType) ? 0 : (target.weaknesses.has(this.attackType) ? this.effectivePower() * 2 : this.effectivePower());
  }

  /**
   * Selects the target and removes it from the target array.
   * @param {Group[]} targets Targets.
   */
  selectTarget(targets) {
    this.target = null;
    let maxDamage = 0;
    // Select the target with max damage, effective power and initiative
    for (let target of targets) {
      let damage = this.damageTo(target);

      if (damage > 0 &&
        (damage > maxDamage
          || (damage == maxDamage && (target.effectivePower() > this.target.effectivePower()
          || (target.effectivePower() == this.target.effectivePower() && target.initiative > this.target.initiative))))) {
        this.target = target;
        maxDamage = damage;
      }
    }

    if (this.target != null)
      targets.splice(targets.indexOf(this.target), 1);
  }

  /**
   * Clones the group.
   * @returns {State} Copy of the group.
   */
  clone() {
    return new Group(this.army, this.number, this.numberOfUnits, this.hitPoints, this.attackDamage, this.attackType, this.initiative, this.weaknesses, this.immunities);
  }  
}