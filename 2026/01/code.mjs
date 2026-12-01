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
   * @returns {number[]} IDs.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let ids = input.trim().split(/\r?\n/).map((line, index) => {
      if (!/^(\d)+$/.test(line))
        throw new Error(`Invalid data in line ${index + 1}`);
      return parseInt(line);
    });

    consoleLine.innerHTML += " done.";
    return ids;
  }

  /**
   * Finds the product of the three most (part 1) or least (part 2) common IDs.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Product of the three most (part 1) or least (part 2) common IDs.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let ids = this.parse(input);

      let solConsole = this.solConsole;
      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      // Create and ID count map
      let idCountMap = new Map();
      for (let id of ids) {
        if (idCountMap.has(id))
          idCountMap.set(id, idCountMap.get(id) + 1);
        else
          idCountMap.set(id, 1);
      }

      // Create and array of IDs sorted by count in descending (part 1) or ascending (part 2) order.
      let sortedIds = [...idCountMap.entries()].sort((a, b) => part == 1 ? b[1] - a[1] : a[1] - b[1]).map(e => e[0]);
      if (sortedIds.length < 3)
        throw new Error(`Number of IDs is less than 3`);
      
      solConsole.addLine(`Most common IDs: ${sortedIds[0]}, ${sortedIds[1]} and ${sortedIds[2]}.`);
      if (visualization) {
        for (let id of ids) {
          let visConsoleLine = visConsole.addLine(id);
          if (id == sortedIds[0])
            visConsoleLine.classList.add("strongly-highlighted");
          else if (id == sortedIds[1])
            visConsoleLine.classList.add("highlighted");
          else if (id == sortedIds[2])
            visConsoleLine.classList.add("weakly-highlighted");
        }
      }

      return sortedIds[0] * sortedIds[1] * sortedIds[2];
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