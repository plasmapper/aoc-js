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
   * @returns {number[]} Module masses.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let moduleMasses = input.trim().split(/\r?\n/).map((line, index) => {
      if (isNaN(line))
        throw new Error(`Invalid data in line ${index + 1}`);
      return parseInt(line);
    });

    consoleLine.innerHTML += " done.";
    return moduleMasses;
  }

  /**
   * Finds the sum of the fuel requirements.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Sum of the fuel requirements.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let moduleMasses = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let totalFuel = 0;

      // Calculate the required fuel
      for (let mass of moduleMasses) {
        let fuel = Math.floor(mass / 3) - 2;
        totalFuel += fuel;
        if (visualization)
          visConsole.addLine(`${mass} / 3 - 2 = <span class="highlighted">${fuel}</span>`)

        // Calculate the required additional fuel for fuel
        if (part == 2) {
          for (let additionalFuel = Math.floor(fuel / 3) - 2; additionalFuel > 0; fuel = additionalFuel, additionalFuel = Math.floor(fuel / 3) - 2) {
            totalFuel += additionalFuel;
            if (visualization)
              visConsole.addLine(`  ${fuel} / 3 - 2 = <span class="highlighted">${additionalFuel}</span>`)
          }
        }
      }

      return totalFuel;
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