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
   * @returns {Polymer} Polymer.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let polymerString = input.trim();
    if (!/^[a-zA-Z]+$/.test(polymerString))
      throw new Error("Invalid input data");

    let polymer = new Polymer();
    for (let i = 0; i < polymerString.length; i++)
      polymer.add(new PolymerUnit(polymerString[i].toLowerCase(), polymerString[i] == polymerString[i].toLowerCase() ? -1 : 1));

    consoleLine.innerHTML += " done.";
    return polymer;
  }

  /**
   * Finds the number of units in the polymer after all reactions (part 1) or the minimum number of units in the polymer after removing units of one type and all reactions (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of units in the polymer after all reactions (part 1) or the minimum number of units in the polymer after removing units of one type and all reactions (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let polymer = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      if (visualization)
        visConsole.addLine(`Initial length: ${polymer.length}.`)

      if (part == 1) {
        polymer.react();

        if (visualization)
          visConsole.addLine(`Length after reactions: ${polymer.length}.`)

        return polymer.length;
      }
      else {
        // Create a set of unit types
        let unitTypeSet = new Set();
        for (let unit = polymer.firstUnit; unit != null; unit = unit.next)
          unitTypeSet.add(unit.type);

        // Create a map with unit type as a key and the polymer length after removing the unit and carrying out all reactions as a value
        let removedUnitTypePolymerLengthMap = new Map();
        for (let unitTypeToRemove of unitTypeSet) {
          let reducedPolymer = new Polymer();
          for (let unit = polymer.firstUnit; unit != null; unit = unit.next) {
            if (unit.type != unitTypeToRemove)
              reducedPolymer.add(unit.clone());
          }
          reducedPolymer.react();
          removedUnitTypePolymerLengthMap.set(unitTypeToRemove, reducedPolymer.length);
        }

        // Sort the map by polymer length
        let removedUnitTypePolymerLengthMapEntryWithMinLength = [...removedUnitTypePolymerLengthMap.entries()].sort((a, b) => a[1] - b[1])[0];

        if (visualization) {
          visConsole.addLine();
          for (let [unitType, polymerLength] of [...removedUnitTypePolymerLengthMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
            visConsole.addLine(`Length after removing "${unitType}" and reactions: `
              + `<span${unitType == removedUnitTypePolymerLengthMapEntryWithMinLength[0] ? " class='highlighted'" : ""}>${polymerLength}</span>.`);
          }
        }

        return removedUnitTypePolymerLengthMapEntryWithMinLength[1];
      }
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
 * Puzzle polymer unit class.
 */
class PolymerUnit {
  /**
   * @param {string} type Type.
   * @param {number} polarity Polarity.
   */
  constructor(type, polarity) {
    /**
     * Type.
     * @type {string}
     */
    this.type = type;
    /**
     * Polarity.
     * @type {number}
     */
    this.polarity = polarity;
    /**
     * Next polymer unit.
     * @type {PolymerUnit}
     */
    this.next = null;
    /**
     * Previous polymer unit.
     * @type {PolymerUnit}
     */
    this.previous = null;
  }

  /**
   * Clones the unit.
   * @returns {State} Copy of the unit.
   */
  clone() {
    return new PolymerUnit(this.type, this.polarity);
  }
}

/**
 * Puzzle polymer class.
 */
class Polymer {
  /**
   * @param {PolymerUnit} firstUnit First unit.
   */
  constructor() {
    /**
     * First unit.
     * @type {PolymerUnit}
     */
    this.firstUnit = null;
    /**
     * Last unit.
     * @type {PolymerUnit}
     */
    this.lastUnit = null;
    /**
     * Length.
     * @type {number}
     */
    this.length = 0;
  }

  /**
   * Adds a unit to the polymer.
   * @param {PolymerUnit} unit 
   */
  add(unit) {
    if (this.firstUnit == null)
      this.firstUnit = this.lastUnit = unit;
    else {
      this.lastUnit.next = unit;
      unit.previous = this.lastUnit;
      this.lastUnit = unit;
    }
    this.length++;
  }

  /**
   * Carry out all reactions in the polymer.
   */
  react() {
    for (let unit = this.firstUnit; unit != null; ) {
      if (unit.next != null && unit.type == unit.next.type && unit.polarity != unit.next.polarity) {
        let newUnit = unit.previous;
        let newNextUnit = unit.next.next;
        unit.previous = unit.next = unit.next.previous = unit.next.next = null;
        if (newUnit != null)
          newUnit.next = newNextUnit;
        if (newNextUnit != null)
          newNextUnit.previous = newUnit;
        if (unit == this.firstUnit)
          this.firstUnit = newUnit != null ? newUnit : newNextUnit;
        unit = newUnit != null ? newUnit : newNextUnit;
        this.length -= 2;
      }
      else
        unit = unit.next;
    }
  }
}