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
   * @returns {string[]} Barcodes.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let barcodes = input.trim().split(/\r?\n/).map((line, index) => {
      if (!/^[roygbv\?]+$/.test(line))
        throw new Error(`Invalid data in line ${index + 1}`);
      return line;
    });

    consoleLine.innerHTML += " done.";
    return barcodes;
  }

  /**
   * Finds the total number of instructions to print all barcodes (part 1) or the single giant barcode (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Total number of instructions to print all barcodes (part 1) or the single giant barcode (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let barcodes = this.parse(input);
      if (part == 2)
        barcodes = [barcodes.reduce((acc, e) => acc + e, "")];

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let minTotalNumberOfInstructions = 0;
      for (let barcode of barcodes) {
        for (let numberOfInstructions = 1, possible = false; !possible; numberOfInstructions++) {
          let instructions = new Array(numberOfInstructions).fill("?");
          possible = true;
          // Go through the bar code checking if there is a possibility to print it with the specified number of instructions
          for (let i = 0; i < barcode.length && possible; i++) {
            let instructionIndex = i % numberOfInstructions;
            if (barcode[i] != "?" && barcode[i] != instructions[instructionIndex]) {
              if (instructions[instructionIndex] == "?")
                instructions[instructionIndex] = barcode[i];
              else
                possible = false;
            }
          }

          if (possible) {
            if (visualization) {
              visConsole.addLine(`${part == 1 ? `<span class="highlighted">${barcode}</span>` : "Single barcode"}: `
                + `<span class="strongly-highlighted">${numberOfInstructions}</span> instruction${numberOfInstructions == 1 ? "" : "s"} `
                + `(<span class="highlighted">${instructions.join("")}</span>).`);
              visConsole.lines[visConsole.lines.length - 1].style.overflowWrap = "break-word";
            }

            minTotalNumberOfInstructions += numberOfInstructions;
          }
        }
      }

      return minTotalNumberOfInstructions;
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