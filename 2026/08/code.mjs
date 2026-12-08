import { delay, Console, Vector2D, leastCommonMultiple } from "../../utility.mjs";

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
    * seed: string,
    * passwordStart: number,
    * passwordLength: number
    * }} Seed, password start and password length.
    */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let lines = input.trim().split(/\r?\n/);
    if (lines.length != 3)
      throw new Error("Invalid number of lines");
    let match;
    if ((match = lines[0].match(/^Seed: ([a-z]+)$/)) == null)
      throw new Error("Invalid data in line 1");
    let seed = match[1];
    if ((match = lines[1].match(/^Password start: (\d+)$/)) == null)
      throw new Error("Invalid data in line 2");
    let passwordStart = parseInt(match[1]);
    if ((match = lines[2].match(/^Password length: (\d+)$/)) == null)
      throw new Error("Invalid data in line 3");
    let passwordLength = parseInt(match[1]);

    consoleLine.innerHTML += " done.";
    return {seed, passwordStart, passwordLength};
  }

  /**
   * Finds the password.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {string} Password.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let {seed, passwordStart, passwordLength} = this.parse(input);
      if (part == 2)
        passwordStart += 100000000000000;

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let password = "";

      for (let letterNumber of new Array(passwordLength).fill(0).map((e, i) => passwordStart + i)) {
        // While the letter number is not inside the seed find the previous number of the same letter
        while (letterNumber > seed.length) {
          // Find the step number in which the letter appears
          // N - number of letters, n - number of letters in the seed, S - number of steps
          // N = n + (S + 1) * S / 2
          // S * S + S + 2 * (n - N) = 0
          // S = (sqrt(1 + 8 * (N - n)) - 1) / 2
          let stepNumber = Math.ceil((Math.sqrt(1 + 8 * (letterNumber - seed.length)) - 1) / 2);
          let letterNumberInTheAddedLetters = letterNumber - seed.length - (stepNumber) * (stepNumber - 1) / 2;
          // Step S has letters from Sth to (2 * S - 1)th added in reverse order
          let previousLetterNumber = stepNumber + (stepNumber - letterNumberInTheAddedLetters);

          if (visualization)
            visConsole.addLine(`Letter ${letterNumber} is the same as letter ${previousLetterNumber}.`)
          
          letterNumber = previousLetterNumber;
        }

        password += seed[letterNumber - 1];
        if (visualization) {
          visConsole.addLine(`Letter ${letterNumber} is <span class="highlighted">${seed[letterNumber - 1]}<span>.`)
          visConsole.addLine();
        }
      }

      return password;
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