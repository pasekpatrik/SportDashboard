import { deployScript, artifacts } from "../rocketh/deploy.js";

export default deployScript(
  async env => {
    const { deployer } = env.namedAccounts;
    const tipRegistry = await env.deploy("TipRegistry", {
      account: deployer,
      artifact: artifacts.TipRegistry,
    });

    const tipCount = await env.read(tipRegistry, { functionName: "getTipCount" });
    console.log("📊 Published tips:", tipCount.toString());
  },
  {
    tags: ["TipRegistry"],
  },
);
