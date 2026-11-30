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
   * @returns {number[]} Frequency changes.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let frequencyChanges = input.trim().split(/\r?\n/).map((line, index) => {
      let match = line.match(/^([\+\-])(\d+)$/);
      if (match == null)
        throw new Error(`Invalid data in line ${index + 1}`);
      return (match[1] == "+" ? 1 : -1) * parseInt(match[2]);
    });

    consoleLine.innerHTML += " done.";
    return frequencyChanges;
  }

  /**
   * Finds the resulting frequency (part 1) or the first frequency that is reached twice (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Resulting frequency (part 1) or the first frequency that is reached twice (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let frequencyChanges = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let frequency = 0;

      // Find the resulting frequency (part 1)
      if (part == 1) {
        for (let i = 0; i < frequencyChanges.length; i++) {
          let frequencyChange = frequencyChanges[i]
          if (visualization)
            visConsole.addLine(`${frequency} ${frequencyChange >= 0 ? "+" : "-"} ${Math.abs(frequencyChange)} = ${frequency + frequencyChange}`);
          frequency += frequencyChange;
        }
      }
      
      // Find the first frequency that is reached twice (part 2)
      else {
        let frequencySet = new Set();
        for (let i = 0; !frequencySet.has(frequency); i = (i + 1) % frequencyChanges.length) {
          frequencySet.add(frequency);
          frequency += frequencyChanges[i];
        }

        if (visualization) {
          let repeatedFrequency = frequency;
          frequency = 0;

          for (let i = 0, occurrence = 0; occurrence < 2; i = (i + 1) % frequencyChanges.length) {
            let frequencyChange = frequencyChanges[i];
            if (frequency + frequencyChange == repeatedFrequency)
              occurrence++;
            visConsole.addLine(`${frequency} ${frequencyChange >= 0 ? "+" : "-"} ${Math.abs(frequencyChange)} =`
              + ` <span${frequency + frequencyChange == repeatedFrequency ? (occurrence == 1 ? " class='highlighted'" : " class='strongly-highlighted'") : ""}>`
              + `${frequency + frequencyChange}</span>`);
            frequency += frequencyChanges[i];
          }
        }
      }

      return frequency;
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