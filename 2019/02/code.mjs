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
   * Finds the value at position 0 after the program halts (part 1) or (100 * noun + verb) for the noun and the verb that cause the program to produce the output 19690720 (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Value at position 0 after the program halts (part 1) or (100 * noun + verb) for the noun and the verb that cause the program to produce the output 19690720 (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let intcode = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let noun, verb;
      // Run the program
      if (part == 1) {
        if (intcode.memory.length > 20) {
          intcode.memory[1] = 12;
          intcode.memory[2] = 2;
        }
        intcode.run();
      }

      // Find the noun and the verb that cause the program to produce the output 19690720
      else {
        let initialMemory = intcode.memory.slice();
        let requiredOutput = 19690720;
        let error = false;
        for (noun = 0; noun <= 99 && (noun == 0 || error || intcode.memory[0] != requiredOutput); noun++) {
          for (verb = 0; verb <= 99 && (verb == 0 || error || intcode.memory[0] != requiredOutput); verb++) {
            intcode.memory = initialMemory.slice();
            intcode.instructionPointer = 0;
            intcode.memory[1] = noun;
            intcode.memory[2] = verb;
            error = false;
            try {
              intcode.run();
            }
            catch {
              error = true;
            }
          }
        }

        if (error || intcode.memory[0] != requiredOutput)
          throw new Error("Solution not found");
        noun--;
        verb--;

        if (visualization)
          visConsole.addLine(`Noun: <span class="strongly-highlighted">${noun}</span>, verb: <span class="strongly-highlighted">${verb}</span>`)
      }

      if (visualization) {
        visConsole.addLine("Memory:");
        visConsole.addLine(`<span class="highlighted">${intcode.memory[0]}</span>${intcode.memory.length > 1 ? `, ${intcode.memory.slice(1).join(", ")}` : ""}`);
      }

      return part == 1 ? intcode.memory[0] : 100 * noun + verb;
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