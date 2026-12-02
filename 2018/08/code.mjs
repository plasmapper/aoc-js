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
   * @returns {Node} Root node.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let data = input.trim().split(" ");

    let parseNode = (node, data, dataIndex) => {
      if (dataIndex + 2 > data.length || isNaN(data[dataIndex]) || isNaN(data[dataIndex + 1]))
        throw new Error("Invalid input data");
      let numberOfChildren = parseInt(data[dataIndex]);
      let sizeOfMetadata = parseInt(data[dataIndex + 1]);
      
      dataIndex += 2;
      
      for (let i = 0; i < numberOfChildren; i++) {
        let childNode = new Node();
        dataIndex = parseNode(childNode, data, dataIndex);
        node.children.push(childNode);
      }

      for (let i = 0; i < sizeOfMetadata; i++) {
        if (dataIndex >= data.length || isNaN(data[dataIndex]))
          throw new Error("Invalid input data");
        node.metadata.push(parseInt(data[dataIndex]));
        dataIndex++;
      }

      return dataIndex;
    }

    let rootNode = new Node();
    let dataIndex = parseNode(rootNode, data, 0);
    if (dataIndex != data.length)
      throw new Error("Invalid input data");

    consoleLine.innerHTML += " done.";
    return rootNode;
  }

  /**
   * Finds the sum of all metadata entries (part 1) or the root node value (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Sum of all metadata entries (part 1) or the root node value (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let rootNode = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let print = (node, printCallback, prefix) => {
        visConsole.addLine(`${prefix}${printCallback(node)}`);
        for (let child of node.children)
          print(child, printCallback, prefix + " ");
      };

      if (part == 1) {
        let rootNodeMetadataSum = rootNode.calculateMetadataSum();
        if (visualization)
          print (rootNode, e => e.metadata.length < 2 ? `[${e.localMetadataSum}]` : `[${e.metadata.join("+")} = ${e.localMetadataSum}]`, "");
        return rootNodeMetadataSum;
      }
      else {
        let rootNodeValue = rootNode.calculateValue();
        if (visualization)
          print (rootNode, e => `[${e.metadata.join(",")} -> ${e.value}]`, "");
        return rootNodeValue;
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

/**
 * Puzzle node class.
 */
class Node {
  constructor() {
    /**
     * Metadata.
     * @type {number[]}
     */
    this.metadata = [];
    /**
     * Parent.
     * @type {Node}
     */
    this.parent = null;
    /**
     * Children.
     * @type {Node[]}
     */
    this.children = [];
    /**
     * Local metadata sum.
     * @type {number}
     */
    this.localMetadataSum = 0;
    /**
     * Total metadata sum.
     * @type {number}
     */
    this.totalMetadataSum = 0;
    /**
     * Node value.
     * @type {number}
     */
    this.value = 0;
  }

  /**
   * Calculates the sum of the metadata entries of the node and its children recursively.
   * @returns {number} Metadata sum.
   */
  calculateMetadataSum() {
    this.localMetadataSum = this.metadata.reduce((acc, e) => acc + e, 0);
    return this.totalMetadataSum = this.localMetadataSum + this.children.reduce((acc, e) => acc + e.calculateMetadataSum(), 0);
  }

  /**
   * Calculates the node value (sum of children node values indexed by node metadata or the sum of the metadata entries if no children).
   * @returns {number} Node value. 
   */
  calculateValue() {
    return this.value = this.metadata.reduce((acc, e) => {
      if (this.children.length == 0)
        return acc + e;
      else {
        if (e > 0 && e <= this.children.length)
          return acc + this.children[e - 1].calculateValue();
        else
          return acc;
      }
    }, 0);
  }
}