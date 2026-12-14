import { delay, Console, Vector2D } from "../../utility.mjs";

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
    this.noPart2 = true;
  }
  
  /**
    * Parses the puzzle input.
    * @param {string} input Puzzle input.
    * @returns {Room[]} Rooms.
    */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let roomWidth, roomHeight;

    let rooms = input.trim().split(/\r?\n\r?\n\r?\n/).map((block, blockIndex) => {
      let subBlocks = block.trim().split(/\r?\n\r?\n/);
      if (subBlocks.length != 3)
        throw new Error(`Invalid data in block ${blockIndex + 1}`);
      let match;
      if ((match = subBlocks[0].match(/^Room "([a-zA-Z0-9])":$/)) == null)
        throw new Error(`Invalid data in room ${blockIndex + 1}`);
      let name = match[1];
      let recursiveImage = subBlocks[1].trim().split(/\r?\n/).map((line, index, lines) => {
        if (roomHeight == undefined)
          roomHeight = lines.length;
        if (roomWidth == undefined)
          roomWidth = lines[0].length;
        if (lines.length != roomHeight)
          throw new Error(`Invalid number of lines in block ${index + 1} recursive map`);
        if (line.length != roomWidth)
          throw new Error(`Invalid length of line ${index + 1} of block ${index + 1} recursive map`);
        if (!/^[a-zA-Z0-9]+$/.test(line))
          throw new Error(`Invalid data in line ${index + 1} of block ${index + 1} recursive map`);
        return line.split("");
      });
      let mundaneImage = subBlocks[2].trim().split(/\r?\n/).map((line, index, lines) => {
        if (lines.length != roomHeight)
          throw new Error(`Invalid number of lines in block ${index + 1} mundane map`);
        if (line.length != roomWidth)
          throw new Error(`Invalid length of line ${index + 1} of block ${index + 1} mundane map`);
        if (!/^[\.\#]+$/.test(line))
          throw new Error(`Invalid data in line ${index + 1} of block ${index + 1} mundane map`);
        return line.split("");
      });
      return new Room(name, roomWidth, roomHeight, recursiveImage, mundaneImage);
    });

    consoleLine.innerHTML += " done.";
    return rooms;
  }

  /**
   * Finds the number of steps required to get from any empty space in the leftmost column to any empty space in the rightmost column.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of steps required to get from any empty space in the leftmost column to any empty space in the rightmost column.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let rooms = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      // Create name-object map for rooms
      let roomMap = new Map();
      rooms.forEach(e => roomMap.set(e.name, e));
      rooms.forEach(e => e.referenceRooms = roomMap);

      // Find paths in rooms deployed in mundane mode
      rooms.forEach(e => e.findMundanePaths());

      // Find paths in rooms deployed in recursive mode
      for (let i = 0; i < 9; i ++)
        rooms.forEach(e => e.findRecursivePaths());

      let roomT = rooms.find(e => e.name == "T");
      if (roomT == undefined)
        throw new Error("Room T not found");

      let paths = roomT.paths[roomT.paths.length - 1].filter(e => e.points[0].x == 0 && e.points[1].x == roomT.widths[roomT.widths.length - 1] - 1);
      if (paths.length == 0)
        throw new Error("Path not found");
      paths.sort((a, b) => a.length - b.length);

      if (visualization) {
        visConsole.addLine(`Room T is ${roomT.widths[roomT.widths.length - 1]} x ${roomT.heights[roomT.heights.length - 1]}.`);
        visConsole.addLine(`The shortest path from any empty space in the leftmost column to any empty space in the rightmost column has ${paths[0].length - 1} steps.`);
      }

      return paths[0].length - 1;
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
 * Puzzle room class.
 */
class Room {
  /**
   * @param {string} name Name.
   * @param {number} width Map width.
   * @param {number} height Map height.
   * @param {string[][]} recursiveImage Recursive image.
   * @param {string[][]} mundaneImage Mundane image.
   */
  constructor(name, width, height, recursiveImage, mundaneImage) {
    /**
     * Name.
     * @type {string}
     */
    this.name = name;
    /**
     * Map widths (for mundane and then recursive deployments).
     * @type {number[]}
     */
    this.widths = [width];
    /**
     * Map heights (for mundane and then recursive deployments).
     * @type {number[]}
     */
    this.heights = [height];
    /**
     * Recursive image.
     * @type {string[][]}
     */
    this.recursiveImage = recursiveImage;
    /**
     * Mundane image.
     * @type {string[][]}
     */
    this.mundaneImage = mundaneImage;
    /**
     * Reference rooms.
     * @type {Map<string, Room>}
     */
    this.referenceRooms = new Map();
    /**
     * Paths (for mundane and then recursive deployments).
     * @type {Path[][]}
     */
    this.paths = [];
  }

  /**
   * Finds the paths in the mundane deployment of the room and adds them to this.paths.
   */
  findMundanePaths() {
    // Create an array of border points
    let borderPoints = [];
    for (let x = 0; x < this.widths[0]; x++)
      borderPoints.push(new Vector2D(x, 0), new Vector2D(x, this.heights[0] - 1));
    for (let y = 0; y < this.heights[0]; y++)
      borderPoints.push(new Vector2D(0, y), new Vector2D(this.widths[0] - 1, y));
    // Find empty border points (doorways)
    let doorways = borderPoints.filter(e => this.mundaneImage[e.y][e.x] == ".");

    this.paths = [[]];
    let directions = [new Vector2D(0, -1), new Vector2D(1, 0), new Vector2D(0, 1), new Vector2D(-1, 0)];
    // For every doorway find paths to other doorways
    for (let startPoint of doorways) {
      let visitedPoints = [startPoint];
      for (let points = [startPoint], distance = 1; points.length; distance++) {
        let newPoints = [];
        for (let point of points) {
          newPoints.push(...directions.map(e => e.clone().add(point))
            .filter(e => e.x >= 0 && e.y >= 0 && e.x < this.widths[0] && e.y < this.heights[0] && this.mundaneImage[e.y][e.x] == "." && visitedPoints.find(vp => vp.equals(e)) == undefined)
            .map(e => {
              visitedPoints.push(e);
              return e;
            }));
        }
        this.paths[0].push(...newPoints.filter(ep => doorways.find(bp => bp.equals(ep)) != undefined).map(e => new Path([startPoint, e], distance + 1)));
        points = newPoints;
      }
    }
  }

  /**
   * Finds the paths in the next recursive deployment of the room and adds them to this.paths.
   */
  findRecursivePaths() {
    // Calculate the width and height of the recursive deployment of the room
    this.widths.push(this.widths[this.widths.length - 1] * this.widths[0]);
    this.heights.push(this.heights[this.heights.length - 1] * this.heights[0]);

    let directions = [new Vector2D(0, -1), new Vector2D(1, 0), new Vector2D(0, 1), new Vector2D(-1, 0)];
    // Create an array of border points
    let borderPoints = [];
    for (let x = 0; x < this.widths[0]; x++)
      borderPoints.push(new Vector2D(x, 0), new Vector2D(x, this.heights[0] - 1));
    for (let y = 0; y < this.heights[0]; y++)
      borderPoints.push(new Vector2D(0, y), new Vector2D(this.widths[0] - 1, y));

    // Find paths that start at the border of the room
    let paths = [];
    for (let borderPoint of borderPoints) {
      let subRoom = this.referenceRooms.get(this.recursiveImage[borderPoint.y][borderPoint.x]);
      let cornerPoint = new Vector2D(borderPoint.x * this.widths[this.widths.length - 2], borderPoint.y * this.heights[this.heights.length - 2]);
      paths.push(...subRoom.paths[this.paths.length - 1].map(path => new Path(path.points.map(point => point.clone().add(cornerPoint)), path.length))
        .filter(e => e.points[0].x == 0 || e.points[0].y == 0 || e.points[0].x == this.widths[this.widths.length - 1] - 1 || e.points[0].y == this.heights[this.heights.length - 1] - 1));
    }

    // Find all paths that go from one border to another
    let resultPaths = [];
    while (paths.length) {
      let newPaths = [];
      for (let path of paths) {
        // Find path segments in the neighbor sub rooms
        let lastPoint = path.points[path.points.length - 1];
        let subRoomLocation = new Vector2D(Math.floor(lastPoint.x / this.widths[this.widths.length - 2]),
          Math.floor(lastPoint.y / this.heights[this.heights.length - 2]));
        let neighborSubRoomLocations = directions.map(e => e.clone().add(subRoomLocation)).filter(e => e.x >= 0 && e.y >= 0 && e.x < this.widths[0] && e.y < this.heights[0]);
        let neighborPathSegments = [];
        for (let neighborSubRoomLocation of neighborSubRoomLocations) {
          let cornerPoint = new Vector2D(neighborSubRoomLocation.x * this.widths[this.widths.length - 2], neighborSubRoomLocation.y * this.heights[this.heights.length - 2]);
          neighborPathSegments.push(...this.referenceRooms.get(this.recursiveImage[neighborSubRoomLocation.y][neighborSubRoomLocation.x]).paths[this.paths.length - 1]
            .map(path => new Path(path.points.map(point => point.clone().add(cornerPoint)), path.length)));
        }

        // Create new paths with the neighbor path segments
        for (let pathSegment of neighborPathSegments.filter(e => e.points[0].clone().subtract(lastPoint).manhattanLength() == 1)
            .filter(ps => path.points.find(p => p.equals(ps.points[1])) == undefined)) {
          let newPath = new Path([...path.points, ...pathSegment.points], path.length + pathSegment.length);
          lastPoint = newPath.points[newPath.points.length - 1];
          if (lastPoint.x == 0 || lastPoint.y == 0 || lastPoint.x == this.widths[this.widths.length - 1] - 1 || lastPoint.y == this.heights[this.heights.length - 1] - 1) {
            let resultPath = new Path([path.points[0], lastPoint], newPath.length);
            let existingResultPathIndex = resultPaths.findIndex(e => e.points[0].equals(path.points[0]) && e.points[1].equals(path.points[1]));
            if (existingResultPathIndex < 0)
              resultPaths.push(resultPath);
            else if (resultPaths[existingResultPathIndex].length > resultPath.length)
              resultPaths[existingResultPathIndex] = resultPath;
          }
          else
            newPaths.push(newPath);
        }
      }
      paths = newPaths;
    }
    this.paths.push(resultPaths);
  }
}

/**
 * Puzzle path class.
 */
class Path {
  /**
   * @param {Vector2D[]} points Path points.
   * @param {number} length Length.
   */
  constructor(points, length) {
    /**
     * Path points.
     * @type {Vector2D[]}
     */
    this.points = points;
    /**
     * Length.
     * @type {number}
     */
    this.length = length;
  }
}