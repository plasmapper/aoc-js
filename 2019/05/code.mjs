import { delay, Console } from "../../utility.mjs";
import { Intcode } from "../intcode.mjs";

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
   * @returns {Intcode} Intcode.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let memory = input.trim().split(",").map(e => {
      if (isNaN(e))
        throw new Error("Invalid input data");
      return parseInt(e);
    });

    consoleLine.innerHTML += " done.";
    return new Intcode(memory);
  }

  /**
   * Finds the diagnostic code for system ID 1 (part 1) or 5 (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Diagnostic code for system ID 1 (part 1) or 5 (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let intcode = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      intcode.input = [part == 1 ? 1 : 5];
      intcode.run();

      if (intcode.output.length == 0)
        throw new Error("Program output is empty");

      if (!intcode.output.slice(0, intcode.output.length - 1).every(e => e == 0))
        throw new Error("Not all tests passed");

      if (visualization) {
        visConsole.addLine("Output:");
        visConsole.addLine(`${intcode.output.length > 1 ? `${intcode.output.slice(0, intcode.output.length - 1).join(", ")}, ` : ""}<span class="highlighted">${intcode.output[intcode.output.length - 1]}</span>`);
      }

      return intcode.output[intcode.output.length - 1];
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