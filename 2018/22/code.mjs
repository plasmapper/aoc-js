import { delay, Console, PixelMap, Vector2D, Graph } from "../../utility.mjs";

const rockyColorIndex = 1;
const rockyColor = "#999999";
const wetColorIndex = 2;
const wetColor = "#0000aa";
const narrowColorIndex = 3;
const narrowColor = "#00aa00";
const pathColorIndex = 4;
const pathColor = "#ffffff";
const targetColorIndex = 5;
const targetColor = "#ffff00";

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
   * caveDepth: number,
   * target: Vector2D
   * }} Cave system depth and the target coordinates.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let lines = input.trim().split(/\r?\n/);
    if (lines.length != 2)
      throw new Error("Invalid input data");
    let match;
    if ((match = lines[0].match(/^depth: (\d+)$/)) == null)
      throw new Error(`Invalid data in line 1`);
    let caveDepth = parseInt(match[1]);
    if ((match = lines[1].match(/^target: (\d+),(\d+)$/)) == null)
      throw new Error(`Invalid data in line 2`);
    let target = new Vector2D(parseInt(match[1]), parseInt(match[2]));

    consoleLine.innerHTML += " done.";
    return {caveDepth, target};
  }

  /**
   * Finds the total risk level for the smallest rectangle that includes 0,0 and the target coordinates (part 1) or the fewest number of minutes required to reach the target (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Total risk level for the smallest rectangle that includes 0,0 and the target coordinates (part 1) or the fewest number of minutes required to reach the target (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let {caveDepth, target} = this.parse(input);
      let geologicIndexXMultiplier = 16807, geologicIndexYMultiplier = 48271, erosionLevelDivider = 20183;
      let mapWidth = (target.x + 1) + (part == 1 ? 0 : 100);
      let mapHeight = (target.y + 1) + (part == 1 ? 0 : 100);

      // Create the maps of the geologic index, erosion level and type
      let geologicIndexMap = new Array(mapHeight).fill(0).map(e => new Array(mapWidth).fill(0));
      let erosionLevelMap = new Array(mapHeight).fill(0).map(e => new Array(mapWidth).fill(0));
      let typeMap = new Array(mapHeight).fill(0).map(e => new Array(mapWidth).fill(0));

      geologicIndexMap[0][0] = 0;
      erosionLevelMap[0][0] = (geologicIndexMap[0][0] + caveDepth) % erosionLevelDivider;

      for (let x = 1; x < mapWidth; x++) {
        geologicIndexMap[0][x] = geologicIndexXMultiplier * x;
        erosionLevelMap[0][x] = (geologicIndexMap[0][x] + caveDepth) % erosionLevelDivider;
      }
      for (let y = 1; y < mapHeight; y++) {
        geologicIndexMap[y][0] = geologicIndexYMultiplier * y;
        erosionLevelMap[y][0] = (geologicIndexMap[y][0] + caveDepth) % erosionLevelDivider;
      }
      
      for (let y = 1; y < mapHeight; y++) {
        for (let x = 1; x < mapWidth; x++) {
          if (x == target.x && y == target.y) {
            geologicIndexMap[y][x] = 0;
            erosionLevelMap[y][x] = (geologicIndexMap[y][x] + caveDepth) % erosionLevelDivider;
          }
          else {
            geologicIndexMap[y][x] = (erosionLevelMap[y - 1][x] * erosionLevelMap[y][x - 1]);
            erosionLevelMap[y][x] = (geologicIndexMap[y][x] + caveDepth) % erosionLevelDivider;
          }
        }
      }

      typeMap = erosionLevelMap.map(line => line.map(e => e % 3));

      if (part == 1) {
        if (visualization) {
          let pixelMap = new PixelMap(mapWidth, mapHeight);
          this.visContainer.append(pixelMap.container);
          pixelMap.palette[rockyColorIndex] = rockyColor;
          pixelMap.palette[wetColorIndex] = wetColor;
          pixelMap.palette[narrowColorIndex] = narrowColor;
          pixelMap.palette[pathColorIndex] = pathColor;
          pixelMap.palette[targetColorIndex] = targetColor;
          
          for (let x = 0; x < mapWidth; x++) {
            for (let y = 0; y < mapHeight; y++)
              pixelMap.drawPixel(x, y, typeMap[y][x] + 1);
          }
          pixelMap.drawPixel(target.x, target.y, targetColorIndex);
        }      

        return typeMap.reduce((acc, line) => acc + line.reduce((lineAcc, e) => lineAcc + e, 0), 0);
      }

      // Create graph
      let graph = new Graph();

      // Create nodes
      let directions = [new Vector2D(1, 0), new Vector2D(0, 1), new Vector2D(-1, 0), new Vector2D(0, -1)];
      let tools = ["torch", "gear", "none"];
      let regionTypes = {rocky: 0, wet: 1, narrow: 2};
      let suitableTypesForTools = {
        torch: [regionTypes.rocky, regionTypes.narrow],
        gear: [regionTypes.rocky, regionTypes.wet],
        none: [regionTypes.wet, regionTypes.narrow]
      }

      let nodes = Array.from({length: mapWidth}, (e, x) => Array.from({length: mapHeight},
        (e, y) => tools.map(tool => {
        let node = new GraphNode(new Vector2D(x, y), tool);
        graph.addNode(node);
        return node;
      })));

      // Create edges
      nodes.forEach((e, x) => e.forEach((e, y) => e.forEach((node, nodeToolIndex) => {
        let currentRegionType = typeMap[y][x];
        if (suitableTypesForTools[node.tool].indexOf(currentRegionType) >= 0) {
          graph.addDirectedEdge(node, nodes[x][y][tools.findIndex(tool => tool != node.tool && suitableTypesForTools[tool].indexOf(currentRegionType) >= 0)], 7);

          directions.forEach(direction => {
            let neighborPosition = new Vector2D(x + direction.x, y + direction.y);
            if (neighborPosition.x >= 0 && neighborPosition.x < mapWidth && neighborPosition.y >= 0 && neighborPosition.y < mapHeight) {
              let neighborRegionType = typeMap[neighborPosition.y][neighborPosition.x];
              if (suitableTypesForTools[node.tool].indexOf(neighborRegionType) >= 0)
                graph.addDirectedEdge(node, nodes[neighborPosition.x][neighborPosition.y][nodeToolIndex], 1);
            }
          });
        }
      })));

      // Find the shortest path
      let startNode = nodes[0][0][tools.indexOf("torch")];
      let endNode = nodes[target.x][target.y][tools.indexOf("torch")];
      let shortestPath = graph.findShortestPath(startNode, endNode);

      let totalNumberOfMinutes = 0;
      for (let i = 1; i < shortestPath.length; i++)
        totalNumberOfMinutes += shortestPath[i].tool == shortestPath[i - 1].tool ? 1 : 7;

      if (visualization) {
        let solConsole = this.solConsole;
        solConsole.addLine(`Total number of minutes: ${totalNumberOfMinutes}.`);
        let solConsoleLine = solConsole.addLine();

        mapWidth = target.x;
        mapHeight = target.y;
        shortestPath.forEach(e => {
          mapWidth = Math.max(mapWidth, e.position.x);
          mapHeight = Math.max(mapHeight, e.position.y);
        });
        mapWidth++;
        mapHeight++;

        let pixelMap = new PixelMap(mapWidth, mapHeight);
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[rockyColorIndex] = rockyColor;
        pixelMap.palette[wetColorIndex] = wetColor;
        pixelMap.palette[narrowColorIndex] = narrowColor;
        pixelMap.palette[pathColorIndex] = pathColor;
        pixelMap.palette[targetColorIndex] = targetColor;
        
        for (let x = 0; x < mapWidth; x++) {
          for (let y = 0; y < mapHeight; y++)
            pixelMap.drawPixel(x, y, typeMap[y][x] + 1);
        }
        pixelMap.drawPixel(target.x, target.y, targetColorIndex);

        let numberOfMinutes = 0;
        for (let i = 0; i < shortestPath.length; i++) {
          if (this.isStopping)
            return;

          if (i != 0)
            numberOfMinutes += shortestPath[i].tool == shortestPath[i - 1].tool ? 1 : 7;

          solConsoleLine.innerHTML = `Number of minutes: ${numberOfMinutes}.`;
          
          if (!shortestPath[i].position.equals(target))
            pixelMap.drawPixel(shortestPath[i].position.x, shortestPath[i].position.y, pathColorIndex);
            
          await(delay(1));
        }
      }  

      return totalNumberOfMinutes;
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
 * Puzzle graph node class.
 */
class GraphNode {
  /**
   * @param {Vector2D} position Position.
   * @param {string} tool Tool ("torch", "gear" or "none").
   */
  constructor(position, tool) {
    /**
     * Position.
     * @type {Vector2D}
     */
    this.position = position;
    /**
     * Tool ("torch", "gear" or "none").
     * @type {string}
     */
    this.tool = tool;
  }
}