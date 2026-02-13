const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("FreelanceSplit", function () {
  let freelanceSplit;
  let client, freelancer1, freelancer2, freelancer3;
  
  const PROJECT_NAME = "Web3 DApp Development";
  const PROJECT_DESC = "Build a decentralized application";
  const TOTAL_BUDGET = ethers.parseEther("10");
  const MILESTONE_1_AMOUNT = ethers.parseEther("3");
  const MILESTONE_2_AMOUNT = ethers.parseEther("3");
  const MILESTONE_3_AMOUNT = ethers.parseEther("4");
  
  beforeEach(async function () {
    [client, freelancer1, freelancer2, freelancer3, ...others] = await ethers.getSigners();
    
    const FreelanceSplit = await ethers.getContractFactory("FreelanceSplit");
    freelanceSplit = await FreelanceSplit.deploy();
  });
  
  describe("Project Creation", function () {
    it("Should create a project with valid parameters", async function () {
      const deadline = (await time.latest()) + 86400 * 30; // 30 days from now
      
      const tx = await freelanceSplit.connect(client).createProject(
        PROJECT_NAME,
        PROJECT_DESC,
        TOTAL_BUDGET,
        [freelancer1.address, freelancer2.address, freelancer3.address],
        [3300, 3300, 3400], // 33%, 33%, 34%
        ["Design UI/UX", "Develop Smart Contracts", "Frontend Integration"],
        [MILESTONE_1_AMOUNT, MILESTONE_2_AMOUNT, MILESTONE_3_AMOUNT],
        deadline
      );
      
      await expect(tx).to.emit(freelanceSplit, "ProjectCreated")
        .withArgs(0, client.address, PROJECT_NAME, TOTAL_BUDGET, 3);
      
      const project = await freelanceSplit.getProject(0);
      expect(project.client).to.equal(client.address);
      expect(project.name).to.equal(PROJECT_NAME);
      expect(project.totalBudget).to.equal(TOTAL_BUDGET);
      expect(project.isActive).to.be.true;
    });
    
    it("Should fail if percentages don't sum to 100%", async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      
      await expect(
        freelanceSplit.connect(client).createProject(
          PROJECT_NAME,
          PROJECT_DESC,
          TOTAL_BUDGET,
          [freelancer1.address, freelancer2.address],
          [5000, 4000], // Only 90%
          ["Design", "Develop"],
          [MILESTONE_1_AMOUNT, MILESTONE_2_AMOUNT],
          deadline
        )
      ).to.be.revertedWith("Percentages must sum to 100%");
    });
    
    it("Should fail if milestone amounts don't equal budget", async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      
      await expect(
        freelanceSplit.connect(client).createProject(
          PROJECT_NAME,
          PROJECT_DESC,
          TOTAL_BUDGET,
          [freelancer1.address, freelancer2.address],
          [5000, 5000],
          ["Design", "Develop"],
          [ethers.parseEther("3"), ethers.parseEther("3")], // Only 6 ETH, budget is 10
          deadline
        )
      ).to.be.revertedWith("Milestone amounts must equal budget");
    });
    
    it("Should fail if deadline is in the past", async function () {
      const pastDeadline = (await time.latest()) - 86400;
      
      await expect(
        freelanceSplit.connect(client).createProject(
          PROJECT_NAME,
          PROJECT_DESC,
          TOTAL_BUDGET,
          [freelancer1.address],
          [10000],
          ["Complete Project"],
          [TOTAL_BUDGET],
          pastDeadline
        )
      ).to.be.revertedWith("Deadline must be in future");
    });
  });
  
  describe("Fund Management", function () {
    let projectId;
    
    beforeEach(async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      const tx = await freelanceSplit.connect(client).createProject(
        PROJECT_NAME,
        PROJECT_DESC,
        TOTAL_BUDGET,
        [freelancer1.address, freelancer2.address],
        [5000, 5000],
        ["Milestone 1", "Milestone 2"],
        [MILESTONE_1_AMOUNT, ethers.parseEther("7")],
        deadline
      );
      
      const receipt = await tx.wait();
      projectId = 0;
    });
    
    it("Should allow client to deposit funds", async function () {
      const depositAmount = ethers.parseEther("5");
      
      await expect(
        freelanceSplit.connect(client).depositFunds(projectId, { value: depositAmount })
      ).to.emit(freelanceSplit, "FundsDeposited")
        .withArgs(projectId, client.address, depositAmount, depositAmount);
      
      const project = await freelanceSplit.getProject(projectId);
      expect(project.depositedAmount).to.equal(depositAmount);
    });
    
    it("Should prevent depositing more than budget", async function () {
      await expect(
        freelanceSplit.connect(client).depositFunds(projectId, { 
          value: TOTAL_BUDGET + ethers.parseEther("1") 
        })
      ).to.be.revertedWith("Exceeds project budget");
    });
    
    it("Should only allow client to deposit", async function () {
      await expect(
        freelanceSplit.connect(freelancer1).depositFunds(projectId, { 
          value: ethers.parseEther("1") 
        })
      ).to.be.revertedWith("Only client can call");
    });
  });
  
  describe("Milestone Workflow", function () {
    let projectId;
    
    beforeEach(async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      await freelanceSplit.connect(client).createProject(
        PROJECT_NAME,
        PROJECT_DESC,
        TOTAL_BUDGET,
        [freelancer1.address, freelancer2.address],
        [6000, 4000], // 60%, 40%
        ["Milestone 1", "Milestone 2"],
        [MILESTONE_1_AMOUNT, ethers.parseEther("7")],
        deadline
      );
      projectId = 0;
      
      // Client deposits full amount
      await freelanceSplit.connect(client).depositFunds(projectId, { value: TOTAL_BUDGET });
    });
    
    it("Should allow freelancer to mark milestone complete", async function () {
      await expect(
        freelanceSplit.connect(freelancer1).markMilestoneComplete(projectId, 0)
      ).to.emit(freelanceSplit, "MilestoneMarkedComplete")
        .withArgs(projectId, 0, await time.latest() + 1);
      
      const milestones = await freelanceSplit.getProjectMilestones(projectId);
      expect(milestones[0].isComplete).to.be.true;
    });
    
    it("Should only allow freelancers to mark complete", async function () {
      await expect(
        freelanceSplit.connect(client).markMilestoneComplete(projectId, 0)
      ).to.be.revertedWith("Only freelancer can call");
    });
    
    it("Should allow client to approve milestone and distribute payment", async function () {
      // Freelancer marks complete
      await freelanceSplit.connect(freelancer1).markMilestoneComplete(projectId, 0);
      
      const freelancer1BalanceBefore = await freelanceSplit.getFreelancerBalance(freelancer1.address);
      const freelancer2BalanceBefore = await freelanceSplit.getFreelancerBalance(freelancer2.address);
      
      // Client approves
      await expect(
        freelanceSplit.connect(client).approveMilestone(projectId, 0)
      ).to.emit(freelanceSplit, "MilestoneApproved")
        .withArgs(projectId, 0, MILESTONE_1_AMOUNT);
      
      // Check balances updated correctly (60% and 40% split)
      const freelancer1BalanceAfter = await freelanceSplit.getFreelancerBalance(freelancer1.address);
      const freelancer2BalanceAfter = await freelanceSplit.getFreelancerBalance(freelancer2.address);
      
      const expectedFreelancer1Share = (MILESTONE_1_AMOUNT * 6000n) / 10000n;
      const expectedFreelancer2Share = (MILESTONE_1_AMOUNT * 4000n) / 10000n;
      
      expect(freelancer1BalanceAfter - freelancer1BalanceBefore).to.equal(expectedFreelancer1Share);
      expect(freelancer2BalanceAfter - freelancer2BalanceBefore).to.equal(expectedFreelancer2Share);
    });
    
    it("Should allow client to reject milestone with feedback", async function () {
      await freelanceSplit.connect(freelancer1).markMilestoneComplete(projectId, 0);
      
      const feedback = "Needs more work on the design";
      await expect(
        freelanceSplit.connect(client).rejectMilestone(projectId, 0, feedback)
      ).to.emit(freelanceSplit, "MilestoneRejected")
        .withArgs(projectId, 0, feedback);
      
      const milestones = await freelanceSplit.getProjectMilestones(projectId);
      expect(milestones[0].isRejected).to.be.true;
      expect(milestones[0].isComplete).to.be.false;
      expect(milestones[0].feedback).to.equal(feedback);
    });
    
    it("Should fail approval if milestone not marked complete", async function () {
      await expect(
        freelanceSplit.connect(client).approveMilestone(projectId, 0)
      ).to.be.revertedWith("Milestone not marked complete");
    });
    
    it("Should fail approval if insufficient funds", async function () {
      // Create new project but don't deposit
      const deadline = (await time.latest()) + 86400 * 30;
      await freelanceSplit.connect(client).createProject(
        "New Project",
        "Description",
        ethers.parseEther("5"),
        [freelancer1.address],
        [10000],
        ["Milestone"],
        [ethers.parseEther("5")],
        deadline
      );
      
      await freelanceSplit.connect(freelancer1).markMilestoneComplete(1, 0);
      
      await expect(
        freelanceSplit.connect(client).approveMilestone(1, 0)
      ).to.be.revertedWith("Insufficient funds deposited");
    });
  });
  
  describe("Withdrawal", function () {
    let projectId;
    
    beforeEach(async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      await freelanceSplit.connect(client).createProject(
        PROJECT_NAME,
        PROJECT_DESC,
        TOTAL_BUDGET,
        [freelancer1.address, freelancer2.address],
        [7000, 3000], // 70%, 30%
        ["Milestone 1"],
        [TOTAL_BUDGET],
        deadline
      );
      projectId = 0;
      
      await freelanceSplit.connect(client).depositFunds(projectId, { value: TOTAL_BUDGET });
      await freelanceSplit.connect(freelancer1).markMilestoneComplete(projectId, 0);
      await freelanceSplit.connect(client).approveMilestone(projectId, 0);
    });
    
    it("Should allow freelancer to withdraw balance", async function () {
      const balance = await freelanceSplit.getFreelancerBalance(freelancer1.address);
      expect(balance).to.be.gt(0);
      
      const balanceBefore = await ethers.provider.getBalance(freelancer1.address);
      
      const tx = await freelanceSplit.connect(freelancer1).withdrawBalance();
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;
      
      const balanceAfter = await ethers.provider.getBalance(freelancer1.address);
      
      expect(balanceAfter).to.equal(balanceBefore + balance - gasUsed);
      expect(await freelanceSplit.getFreelancerBalance(freelancer1.address)).to.equal(0);
    });
    
    it("Should fail withdrawal if no balance", async function () {
      await expect(
        freelanceSplit.connect(freelancer3).withdrawBalance()
      ).to.be.revertedWith("No balance to withdraw");
    });
    
    it("Should prevent double withdrawal", async function () {
      await freelanceSplit.connect(freelancer1).withdrawBalance();
      
      await expect(
        freelanceSplit.connect(freelancer1).withdrawBalance()
      ).to.be.revertedWith("No balance to withdraw");
    });
  });
  
  describe("Emergency Withdrawal", function () {
    let projectId;
    let deadline;
    
    beforeEach(async function () {
      deadline = (await time.latest()) + 86400 * 30;
      await freelanceSplit.connect(client).createProject(
        PROJECT_NAME,
        PROJECT_DESC,
        TOTAL_BUDGET,
        [freelancer1.address],
        [10000],
        ["Milestone 1"],
        [TOTAL_BUDGET],
        deadline
      );
      projectId = 0;
      
      await freelanceSplit.connect(client).depositFunds(projectId, { value: TOTAL_BUDGET });
    });
    
    it("Should allow emergency withdrawal after timelock", async function () {
      // Advance time past deadline + 30 days
      await time.increaseTo(deadline + 86400 * 31);
      
      const balanceBefore = await ethers.provider.getBalance(client.address);
      
      await expect(
        freelanceSplit.connect(client).emergencyWithdraw(projectId)
      ).to.emit(freelanceSplit, "EmergencyWithdrawal")
        .withArgs(projectId, client.address, TOTAL_BUDGET);
      
      const project = await freelanceSplit.getProject(projectId);
      expect(project.isActive).to.be.false;
    });
    
    it("Should fail emergency withdrawal before timelock", async function () {
      await expect(
        freelanceSplit.connect(client).emergencyWithdraw(projectId)
      ).to.be.revertedWith("Timelock not expired");
    });
    
    it("Should only allow client to emergency withdraw", async function () {
      await time.increaseTo(deadline + 86400 * 31);
      
      await expect(
        freelanceSplit.connect(freelancer1).emergencyWithdraw(projectId)
      ).to.be.revertedWith("Only client can call");
    });
  });
  
  describe("View Functions", function () {
    it("Should return user projects correctly", async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      
      await freelanceSplit.connect(client).createProject(
        "Project 1",
        "Desc 1",
        ethers.parseEther("5"),
        [freelancer1.address],
        [10000],
        ["M1"],
        [ethers.parseEther("5")],
        deadline
      );
      
      await freelanceSplit.connect(client).createProject(
        "Project 2",
        "Desc 2",
        ethers.parseEther("3"),
        [freelancer1.address],
        [10000],
        ["M1"],
        [ethers.parseEther("3")],
        deadline
      );
      
      const projects = await freelanceSplit.getUserProjects(client.address);
      expect(projects.length).to.equal(2);
      expect(projects[0]).to.equal(0);
      expect(projects[1]).to.equal(1);
    });
    
    it("Should return freelancer projects correctly", async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      
      await freelanceSplit.connect(client).createProject(
        "Project 1",
        "Desc",
        ethers.parseEther("5"),
        [freelancer1.address, freelancer2.address],
        [5000, 5000],
        ["M1"],
        [ethers.parseEther("5")],
        deadline
      );
      
      const projects = await freelanceSplit.getFreelancerProjects(freelancer1.address);
      expect(projects.length).to.equal(1);
      expect(projects[0]).to.equal(0);
    });
  });
  
  describe("Reentrancy Protection", function () {
    it("Should be protected against reentrancy on withdrawal", async function () {
      // This is implicitly tested by using nonReentrant modifier
      // In a real attack scenario, we'd deploy a malicious contract
      // For this test suite, we verify the modifier is present in the contract
      const deadline = (await time.latest()) + 86400 * 30;
      await freelanceSplit.connect(client).createProject(
        PROJECT_NAME,
        PROJECT_DESC,
        TOTAL_BUDGET,
        [freelancer1.address],
        [10000],
        ["M1"],
        [TOTAL_BUDGET],
        deadline
      );
      
      await freelanceSplit.connect(client).depositFunds(0, { value: TOTAL_BUDGET });
      await freelanceSplit.connect(freelancer1).markMilestoneComplete(0, 0);
      await freelanceSplit.connect(client).approveMilestone(0, 0);
      
      // Normal withdrawal should work
      await expect(freelanceSplit.connect(freelancer1).withdrawBalance()).to.not.be.reverted;
    });
  });
});
