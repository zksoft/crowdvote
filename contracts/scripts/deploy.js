const hre = require("hardhat");
async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with:", deployer.address);
  const F = await hre.ethers.getContractFactory("CrowdVote");
  const c = await F.deploy();
  await c.waitForDeployment();
  console.log("VITE_CONTRACT_ADDRESS=" + await c.getAddress());
}
main().catch(e => { console.error(e); process.exit(1); });
