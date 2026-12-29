import { delay, Console, Range } from "../../utility.mjs";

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
   * @returns {Range} Range.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let data = input.trim().split("-");
    if (data.length != 2 || isNaN(data[0]) || isNaN(data[1]))
        throw new Error("Invalid input data");
    let range = new Range(parseInt(data[0]), parseInt(data[1]));

    consoleLine.innerHTML += " done.";
    return range;
  }

  /**
   * Finds the number of different passwords within the range.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of different passwords within the range.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let range = this.parse(input);

      let visConsole = new Console();
      if (visualization) {
        this.visContainer.append(visConsole.container);
        visConsole.addLine("Passwords:");
      }
      
      let numberOfPasswords = 0;
      for (let i = range.from; i <= range.to; i++) {
        let digits = i.toString().split("");
        
        let matchIndex;
        // Going from left to right, the digits never decrease
        if (digits.every((e, i) => i == 0 || e >= digits[i - 1])
        // Two adjacent digits are the same (for part 2 the two adjacent matching digits are not part of a larger group of matching digits)
            && digits.some((e, i) => {
              if (i > 0 && e == digits[i - 1] && (part == 1 || ((i == 1 || digits[i - 2] != e) && (i == digits.length - 1 || digits[i + 1] != e)))) {
                matchIndex = i;
                return true;
              }
              return false;
            })) {
          
          numberOfPasswords++;
          
          if (visualization)
            visConsole.addLine(digits.map((e, i) => i == matchIndex || i == matchIndex - 1 ? `<span class="highlighted">${e}</span>` : e).join(""));
        }
      }

      return numberOfPasswords;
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