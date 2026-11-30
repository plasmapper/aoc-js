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
   * @returns {string[]} Box IDs.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let boxIds = input.trim().split(/\r?\n/).map((line, index) => {
      if (!/^[a-z]+$/.test(line))
        throw new Error(`Invalid data in line ${index + 1}`);
      return line;
    });

    consoleLine.innerHTML += " done.";
    return boxIds;
  }

  /**
   * Finds the box ID list checksum (part 1) or the common letters between the two correct box IDs (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number|string} Box ID list checksum (part 1) or the common letters between the two correct box IDs (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let boxIds = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      // Calculate number of box IDs with a letter twice multiplied by the number of box IDs with a letter thrice (part 1)
      if (part == 1) {
        let numberOfBoxIdsWithLetterTwice = 0;
        let numberOfBoxIdsWithLetterThrice = 0;
        for (let boxId of boxIds) {
          let letters = boxId.split("");
          let letterCountMap = new Map();
          let letterTwice = "";
          let letterThrice = "";
          for (let letter of letters) {
            if (!letterCountMap.has(letter)) {
              let letterCount = letters.reduce((acc, e) => acc + (e == letter ? 1 : 0), 0);
              letterCountMap.set(letter, letterCount);
              if (letterTwice == "" && letterCount == 2)
                letterTwice = letter;
              if (letterThrice == "" && letterCount == 3)
                letterThrice = letter;
            }
          }

          if (letterTwice != "")
            numberOfBoxIdsWithLetterTwice++;
          if (letterThrice != "")
            numberOfBoxIdsWithLetterThrice++;

          if (visualization) {
            let visConsoleString = "";
            for (let letter of letters) {
              if (letter == letterTwice)
                visConsoleString += `<span class="highlighted">${letter}</span>`;
              else if (letter == letterThrice)
                visConsoleString += `<span class="strongly-highlighted">${letter}</span>`;
              else
                visConsoleString += letter;
            }
            visConsole.addLine(visConsoleString);
          }
        }
 
        return numberOfBoxIdsWithLetterTwice * numberOfBoxIdsWithLetterThrice;
      }

      // Find the common letters between the two correct box IDs (part 2)
      else {
        let correctBoxIdIndex1 = -1, correctBoxIdIndex2 = -1;
        let differentLetterIndex = -1;
        for (let boxIdIndex1 = 0; boxIdIndex1 < boxIds.length && correctBoxIdIndex1 < 0; boxIdIndex1++) {
          for (let boxIdIndex2 = boxIdIndex1 + 1; boxIdIndex2 < boxIds.length && correctBoxIdIndex2 < 0; boxIdIndex2++) {
            let boxId1 = boxIds[boxIdIndex1], boxId2 = boxIds[boxIdIndex2];
            if (boxId1.length == boxId2.length) {
              let numberOfDifferentLetters = 0;
              for (let i = 0; i < boxId1.length; i++) {
                if (boxId1[i] != boxId2[i]) {
                  numberOfDifferentLetters++;
                  differentLetterIndex = i;
                }
              }

              if (numberOfDifferentLetters == 1) {
                correctBoxIdIndex1 = boxIdIndex1;
                correctBoxIdIndex2 = boxIdIndex2;
              }
            }
          }
        }

        if (correctBoxIdIndex1 < 0 || correctBoxIdIndex2 < 0)
          throw new Error("Solution not found");

        if (visualization) {
          for (let boxIdIndex = 0; boxIdIndex < boxIds.length; boxIdIndex++) {
            let boxId = boxIds[boxIdIndex];
            if (boxIdIndex == correctBoxIdIndex1 || boxIdIndex == correctBoxIdIndex2) {
              let visConsoleString = "";
              for (let i = 0; i < boxId.length; i++) {
                if (i == differentLetterIndex)
                  visConsoleString += `<span class="error">${boxId[i]}</span>`;
                else
                  visConsoleString += `<span class="highlighted">${boxId[i]}</span>`;
              }
              visConsole.addLine(visConsoleString);
            }
            else
              visConsole.addLine(boxId);
          }
        }

        return boxIds[correctBoxIdIndex1].slice(0, differentLetterIndex) + boxIds[correctBoxIdIndex1].slice(differentLetterIndex + 1);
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