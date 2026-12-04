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
   * @returns {string} Number of recipes as a string.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let line = input.trim();
    if (isNaN(line))
      throw new Error("Invalid input data")

    consoleLine.innerHTML += " done.";
    return line;
  }

  /**
   * Finds the scores of the ten recipes immediately after the specified number of recipes (part 1) or the number of the recipes before the scpecified score sequence (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {string|number} Scores of the ten recipes immediately after the specified number of recipes (part 1) or the number of the recipes before the scpecified score sequence (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let inputString = this.parse(input);
      let part1NumberOfRecipes = parseInt(inputString);
      let part2ScoreString = inputString;
      let part2ScoreArray = part2ScoreString.split("").map(e => parseInt(e));
      let recipes = [3, 7];
      let elf1Index = 0, elf2Index = 1;

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let part2ScoreStringIndex = 0;
      if (part == 1 || (part2ScoreString != recipes[0].toString() && part2ScoreString != recipes[1].toString())) {
        for (let finished = false; !finished; ) {
          let newNumber = recipes[elf1Index] + recipes[elf2Index];
          if (newNumber >= 10)
            recipes.push(1, newNumber - 10);
          else
            recipes.push(newNumber);
          elf1Index = (elf1Index + 1 + recipes[elf1Index]) % recipes.length;
          elf2Index = (elf2Index + 1 + recipes[elf2Index]) % recipes.length;

          if (part == 1 && recipes.length >= part1NumberOfRecipes + 10)
            finished = true;
          if (part == 2) {
            if (recipes.length >= part2ScoreArray.length
                && recipes.slice(recipes.length - part2ScoreArray.length, recipes.length).every((e, i) => e == part2ScoreArray[i])) {
              part2ScoreStringIndex = recipes.length - part2ScoreArray.length;
              finished = true;
            }
            if (newNumber >= 10 && recipes.length >= part2ScoreArray.length + 1
                && recipes.slice(recipes.length - part2ScoreArray.length - 1, recipes.length - 1).every((e, i) => e == part2ScoreArray[i])) {
              part2ScoreStringIndex = recipes.length - part2ScoreArray.length - 1;
              finished = true;
            }
          }
        }
      }
      else
        part2ScoreStringIndex = recipes[0] == part2ScoreArray[0] ? 0 : 1;

      if (part == 1) {
        let scoreString = recipes.slice(part1NumberOfRecipes, part1NumberOfRecipes + 10).join("");
        if (visualization) {
          visConsole.addLine(`After <span class="highlighted">${part1NumberOfRecipes}</span> recipe${part1NumberOfRecipes == 1 ? "" : "s"}, `
            + `the scores of the next ten would be <span class="strongly-highlighted">${scoreString}</span>.`);
        }
        return scoreString;
      }
      else {
        if (visualization) {
          visConsole.addLine(`<span class="highlighted">${part2ScoreString}</span> first appears after `
            + `<span class="strongly-highlighted">${part2ScoreStringIndex}</span> recipe${part2ScoreStringIndex == 1 ? "" : "s"}.`);
        }
        return part2ScoreStringIndex;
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