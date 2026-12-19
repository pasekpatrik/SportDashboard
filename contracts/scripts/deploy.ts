import { network } from "hardhat";

const connection = await network.create();
const { ethers } = connection;

const factory = await ethers.getContractFactory("TipRegistry");
const registry = await factory.deploy();
await registry.waitForDeployment();

console.log(await registry.getAddress());
