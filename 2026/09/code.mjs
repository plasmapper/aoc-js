import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const obstructionColorIndex = 1;
const obstructionColor = "#00aa00";
const traceColorIndex = 2;
const traceColor = "#ffffff";

export default class {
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
   * @returns {Board} Board.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let board = new Board(input.trim().split(/\r?\n/).map((line, index, lines) => {
      if (line.length != lines[0].length)
        throw new Error(`Invalid length of line ${index + 1}`);
      if (!/^[\.\#\-\|LFJ7]+$/.test(line))
        throw new Error(`Invalid data in line ${index + 1}`);
      return line.split("");
    }));

    consoleLine.innerHTML += " done.";
    return board;
  }

  /**
   * Finds the number of microseconds necessary to print a partially (part 1) or fully (part 2) repaired mainboard.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of microseconds necessary to print a partially (part 1) or fully (part 2) repaired mainboard.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let board = this.parse(input);

      let directions = [new Vector2D(0, -1), new Vector2D(1, 0), new Vector2D(0, 1), new Vector2D(-1, 0)];

      let pixelMapTileSize = 3;
      let pixelMap = new PixelMap(board.width * pixelMapTileSize, board.height * pixelMapTileSize);
      if (visualization) {
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[obstructionColorIndex] = obstructionColor;
        pixelMap.palette[traceColorIndex] = traceColor;
      }

      let traceBaseTimesToPrint = {"|": 2, "-": 3, "F": 5, "7": 7, "L": 11, "J": 13};

      // Add all uniquely determined traces
      for (let locationQueue = board.image.map((line, y) => line.map((e, x) => new Vector2D(x, y))).flat().filter(e => board.image[e.y][e.x] == "."); locationQueue.length > 0; ) {
        let location = locationQueue.pop();
        if (board.image[location.y][location.x] == ".") {
          let possibleTraces = board.findPossibleTraces(location.x, location.y);
          if (possibleTraces.length == 1) {
            board.image[location.y][location.x] = possibleTraces[0];
            locationQueue.push(...directions.map(e => e.clone().add(location)).filter(e => e.x >= 0 && e.y >= 0 && e.x < board.width && e.y < board.height && board.image[e.y][e.x] == "."));
          }
        }
      }

      if (part == 2) {
        let maxLoopLength = board.image.reduce((acc, line) => acc + line.reduce((lineAcc, e) => lineAcc + (e != "#" ? 1 : 0), 0), 0);

        // Find all empty areas
        let emptyAreas = [];
        let emptyLocationSet = new Set()
        for (let emptyLocation = board.findLocation(e => e == "."); emptyLocation != undefined; emptyLocation = board.findLocation((e, x, y) => e == "." && !emptyLocationSet.has(`${x},${y}`))) {
          let emptyArea = new EmptyArea();
          emptyArea.locations = [emptyLocation];
          emptyLocationSet.add(`${emptyLocation.x},${emptyLocation.y}`);
          for (let locations = [emptyLocation]; locations.length > 0; ) {
            let newLocations = [];
            for (let location of locations) {
              directions.map(d => d.clone().add(location))
                  .filter(e => e.x >= 0 && e.y >= 0 && e.x < board.width && e.y < board.height && board.image[e.y][e.x] == "." && !emptyLocationSet.has(`${e.x},${e.y}`))
                  .forEach(e => {
                newLocations.push(e);
                emptyLocationSet.add(`${e.x},${e.y}`);
              });
            }
            emptyArea.locations.push(...newLocations);
            locations = newLocations;
          }
          emptyAreas.push(emptyArea);
        }

        // Find all possible fillings for the found empty areas
        for (let emptyArea of emptyAreas) {
          emptyArea.possibleBoards = [board];
          for (let location of emptyArea.locations) {
            let newPossibleBoards = [];
            for (let possibleBoard of emptyArea.possibleBoards) {
              for (let possibleTrace of possibleBoard.findPossibleTraces(location.x, location.y)) {
                let possibleBoardCopy = possibleBoard.clone();
                possibleBoardCopy.image[location.y][location.x] = possibleTrace;
                if (!possibleBoardCopy.hasLoop(location, maxLoopLength - 1))
                  newPossibleBoards.push(possibleBoardCopy);
              }
            }
            emptyArea.possibleBoards = newPossibleBoards;
          }

          if (emptyArea.possibleBoards.length == 0)
            throw new Error("Solution not found");
        }

        // Combine empty area fillings to find all possible boards with a single loop
        let possibleBoards = [];
        for (let i = 0; i < emptyAreas.length; i++) {
          let emptyArea = emptyAreas[i];
          if (i == 0)
            possibleBoards = emptyArea.possibleBoards;
          else {
            let newPossibleBoards = [];
            for (let possibleBoard of possibleBoards) {
              for (let emptyAreaPossibleBoard of emptyArea.possibleBoards) {
                let possibleBoardCopy = possibleBoard.clone();
                let noLoop = true;
                emptyArea.locations.forEach(e => {
                  if (noLoop && possibleBoardCopy.image[e.y][e.x] == "." && emptyAreaPossibleBoard.image[e.y][e.x] != ".") {
                    possibleBoardCopy.image[e.y][e.x] = emptyAreaPossibleBoard.image[e.y][e.x];
                    noLoop = !possibleBoardCopy.hasLoop(e, maxLoopLength - 1)
                  }
                });
                if (noLoop)
                  newPossibleBoards.push(possibleBoardCopy);
              }
            }
            possibleBoards = newPossibleBoards;
          }

          if (emptyArea.possibleBoards.length == 0)
            throw new Error("Solution not found");
        }

        possibleBoards = possibleBoards.filter(e => e.hasLoop(new Vector2D(0, 0), maxLoopLength));

        if (possibleBoards.length == 0)
          throw new Error("Solution not found");
        if (possibleBoards.length > 1)
          throw new Error("Solution is not unique");
        board = possibleBoards[0];
      }

      let timeToPrint = board.image.reduce((acc, line, y) => acc + line.reduce((lineAcc, e, x) =>
        lineAcc + ((e == "." || e == "#") ? 0 : traceBaseTimesToPrint[e] * (1 + y + x * 1000)), 0), 0);

      if (visualization) {
        let traces = {
          ".": [],
          "|": [new Vector2D(0, 0), new Vector2D(0, -1), new Vector2D(0, 1)],
          "-": [new Vector2D(0, 0), new Vector2D(-1, 0), new Vector2D(1, 0)],
          "F": [new Vector2D(0, 0), new Vector2D(1, 0), new Vector2D(0, 1)],
          "7": [new Vector2D(0, 0), new Vector2D(-1, 0), new Vector2D(0, 1)],
          "L": [new Vector2D(0, 0), new Vector2D(0, -1), new Vector2D(1, 0)],
          "J": [new Vector2D(0, 0), new Vector2D(-1, 0), new Vector2D(0, -1)]
        };
        let obstacle = [new Vector2D(-1, -1), new Vector2D(0, -1), new Vector2D(1, -1),
                        new Vector2D(-1, 0), new Vector2D(0, 0), new Vector2D(1, 0),
                        new Vector2D(-1, 1), new Vector2D(0, 1), new Vector2D(1, 1)];
        for (let x = 0; x < board.width; x++) {
          for (let y = 0; y < board.height; y++) {
            let pixelMapX = x * pixelMapTileSize + Math.floor(pixelMapTileSize / 2); 
            let pixelMapY = y * pixelMapTileSize + Math.floor(pixelMapTileSize / 2);
            if (board.image[y][x] == "#")
              obstacle.forEach(e => pixelMap.drawPixel(pixelMapX + e.x, pixelMapY + e.y, obstructionColorIndex));
            else
              traces[board.image[y][x]].forEach(e => pixelMap.drawPixel(pixelMapX + e.x, pixelMapY + e.y, traceColorIndex));
          }
        }
      }

      return timeToPrint;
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

/**
 * Puzzle board class.
 */
class Board {
  /**
   * @param {number[][]} image Image.
   */
  constructor(image) {
    /**
     * Image.
     * @type {number[][]}
     */
    this.image = image;
    /**
     * Width.
     * @type {number}
     */
    this.width = image[0].length;
    /**
     * Height.
     * @type {number}
     */
    this.height = image.length;
    /**
     * Path
     */
    this.path = [];
  }

  /**
   * Clones the board.
   * @returns {Board} Copy of the board.
   */
  clone() {
    let newBoard = new Board(this.image.map(line => line.slice()));
    return newBoard;
  }

  /**
   * Finds a location based on a predicate.
   * @param {(imageValue: string, x: number, y: number) => boolean} predicate 
   * @returns {Vector2D} Location or undefined if not found.
   */
  findLocation(predicate) {
    for (let x = 0; x < this.width; x++) {
      for (let y = 0; y < this.height; y++) {
        if (predicate(this.image[y][x], x, y))
          return new Vector2D(x, y);
      }
    }
    return undefined;
  }

  /**
   * Find possible traces for a specified board location.
   * @param {number} x X.
   * @param {number} y Y.
   * @returns {string[]} Possible traces.
   */
  findPossibleTraces(x, y) {
    let canGoLeft = x > 0 && "#|7J".indexOf(this.image[y][x - 1]) < 0;
    let canGoRight = x < this.width - 1 && "#|FL".indexOf(this.image[y][x + 1]) < 0;
    let canGoUp = y > 0 && "#-LJ".indexOf(this.image[y - 1][x]) < 0;
    let canGoDown = y < this.height - 1 && "#-F7".indexOf(this.image[y + 1][x]) < 0;
    let shouldGoLeft = x > 0 && "-FL".indexOf(this.image[y][x - 1]) >= 0;
    let shouldGoRight = x < this.width - 1 && "-7J".indexOf(this.image[y][x + 1]) >= 0;
    let shouldGoUp = y > 0 && "|F7".indexOf(this.image[y - 1][x]) >= 0;
    let shouldGoDown = y < this.height - 1 && "|LJ".indexOf(this.image[y + 1][x]) >= 0;
    
    return ["|", "-", "F", "7", "L", "J"].filter(trace => {
      if (trace == "|")
        return canGoUp && canGoDown && !shouldGoLeft && !shouldGoRight;
      if (trace == "-")
        return canGoLeft && canGoRight && !shouldGoUp && !shouldGoDown;
      if (trace == "F")
        return canGoRight && canGoDown && !shouldGoLeft && !shouldGoUp;
      if (trace == "7")
        return canGoLeft && canGoDown && !shouldGoUp && !shouldGoRight;
      if (trace == "L")
        return canGoUp && canGoRight && !shouldGoLeft && !shouldGoDown;
      if (trace == "J")
        return canGoLeft && canGoUp && !shouldGoRight && !shouldGoDown;
    });
  }

  /**
   * Checks if the board has a loop starting at a specified location with a specified maximum length.
   * @param {Location} startLocation Start location.
   * @param {number} maxLength Maximum length.
   * @returns {boolean} True if the board has a loop.
   */
  hasLoop(startLocation, maxLength) {
    let neighbors = {
      "|": [new Vector2D(0, -1), new Vector2D(0, 1)],
      "-": [new Vector2D(-1, 0), new Vector2D(1, 0)],
      "F": [new Vector2D(1, 0), new Vector2D(0, 1)],
      "7": [new Vector2D(-1, 0), new Vector2D(0, 1)],
      "L": [new Vector2D(0, -1), new Vector2D(1, 0)],
      "J": [new Vector2D(-1, 0), new Vector2D(0, -1)]
    };

    if (this.image[startLocation.y][startLocation.x] == "." || this.image[startLocation.y][startLocation.x] == "#")
      return false;
    let previousLocation = startLocation;
    let location = startLocation.clone().add(neighbors[this.image[startLocation.y][startLocation.x]][0]);
    if (this.image[location.y][location.x] == ".")
      return false;
    
    for (let i = 1; i < maxLength; i++) {
      let nextLocation = neighbors[this.image[location.y][location.x]].map(e => location.clone().add(e)).find(e => !e.equals(previousLocation));
      if (nextLocation.equals(startLocation))
        return true;
      if (this.image[nextLocation.y][nextLocation.x] == ".")
        return false;
      previousLocation = location;
      location = nextLocation;
    }
    return false;
  }
}

/**
 * Puzzle empty area class.
 */
class EmptyArea {
  constructor() {
    /**
     * Locations.
     * @type {Vector2D[]}
     */
    this.locations = [];
    /**
     * Possible boards.
     * @type {Board[]}
     */
    this.possibleBoards = [];
  }
}