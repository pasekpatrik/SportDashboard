import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("TipRegistry", function () {
  async function deployRegistry() {
    const registry = await ethers.deployContract("TipRegistry");
    await registry.waitForDeployment();
    return registry;
  }

  it("publishes and reads a tip", async function () {
    const [publisher] = await ethers.getSigners();
    const registry = await deployRegistry();
    const tipId = ethers.id("tip-1");
    const tipHash = ethers.id("tip-content");

    await expect(registry.publishTip(tipId, tipHash, "Home vs Away", "Home", 72))
      .to.emit(registry, "TipPublished")
      .withArgs(tipId, tipHash, publisher.address, "Home vs Away", "Home", 72n);

    const tip = await registry.getTip(tipId);
    expect(tip.tipHash).to.equal(tipHash);
    expect(tip.matchName).to.equal("Home vs Away");
    expect(tip.pick).to.equal("Home");
    expect(tip.probability).to.equal(72n);
    expect(tip.publisher).to.equal(publisher.address);
    expect(await registry.getTipCount()).to.equal(1n);
    expect(await registry.getTipId(0)).to.equal(tipId);
  });

  it("rejects duplicate ids and invalid probabilities", async function () {
    const registry = await deployRegistry();
    const tipId = ethers.id("tip-1");
    const tipHash = ethers.id("tip-content");

    await registry.publishTip(tipId, tipHash, "Home vs Away", "Home", 72);
    await expect(registry.publishTip(tipId, tipHash, "Home vs Away", "Home", 72)).to.be.revertedWith(
      "Tip already published",
    );

    await expect(registry.publishTip(ethers.id("tip-2"), tipHash, "Home vs Away", "Home", 101)).to.be.revertedWith(
      "Invalid probability",
    );
  });
});
