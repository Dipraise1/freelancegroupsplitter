const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying FreelanceSplit contract...");

  const freelanceSplit = await hre.ethers.deployContract("FreelanceSplit");

  await freelanceSplit.waitForDeployment();

  const address = await freelanceSplit.getAddress();
  console.log(`FreelanceSplit deployed to: ${address}`);

  // Create frontend directory for ABIs if it doesn't exist
  const frontendDir = path.join(__dirname, "../../frontend/src/contracts");
  if (!fs.existsSync(frontendDir)) {
    fs.mkdirSync(frontendDir, { recursive: true });
  }

  // Save contract address
  fs.writeFileSync(
    path.join(frontendDir, "contract-address.json"),
    JSON.stringify({ FreelanceSplit: address }, undefined, 2)
  );

  // Save ABI
  const artifact = await hre.artifacts.readArtifact("FreelanceSplit");
  fs.writeFileSync(
    path.join(frontendDir, "FreelanceSplit.json"),
    JSON.stringify(artifact, null, 2)
  );
  
  console.log("Contract address and ABI saved to frontend directory");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
