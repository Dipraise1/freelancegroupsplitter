// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title FreelanceSplit
 * @dev Automated payment splitting DApp for clients and freelancers
 * @notice This contract manages projects with milestones and automatic payment distribution
 */
contract FreelanceSplit is ReentrancyGuard, Pausable, Ownable {
    
    // ============ Structs ============
    
    struct Freelancer {
        address payable addr;
        uint256 percentage; // in basis points (100 = 1%)
    }
    
    struct Milestone {
        string description;
        uint256 amount;
        bool isComplete;
        bool isApproved;
        bool isRejected;
        string feedback;
        uint256 completedTimestamp;
    }
    
    struct Project {
        uint256 id;
        address payable client;
        string name;
        string description;
        uint256 totalBudget;
        uint256 depositedAmount;
        uint256 paidAmount;
        Freelancer[] freelancers;
        Milestone[] milestones;
        uint256 deadline;
        bool isActive;
        uint256 createdTimestamp;
    }
    
    // ============ State Variables ============
    
    uint256 private _projectIdCounter;
    mapping(uint256 => Project) public projects;
    mapping(address => uint256[]) public userProjects; // client's projects
    mapping(address => uint256[]) public freelancerProjects; // projects freelancer is part of
    mapping(address => uint256) public freelancerBalances; // claimable balances
    
    // ============ Events ============
    
    event ProjectCreated(
        uint256 indexed projectId,
        address indexed client,
        string name,
        uint256 totalBudget,
        uint256 milestoneCount
    );
    
    event FundsDeposited(
        uint256 indexed projectId,
        address indexed client,
        uint256 amount,
        uint256 totalDeposited
    );
    
    event MilestoneMarkedComplete(
        uint256 indexed projectId,
        uint256 milestoneIndex,
        uint256 timestamp
    );
    
    event MilestoneApproved(
        uint256 indexed projectId,
        uint256 milestoneIndex,
        uint256 amount
    );
    
    event MilestoneRejected(
        uint256 indexed projectId,
        uint256 milestoneIndex,
        string feedback
    );
    
    event PaymentDistributed(
        uint256 indexed projectId,
        uint256 milestoneIndex,
        uint256 totalAmount
    );
    
    event FundsWithdrawn(
        address indexed freelancer,
        uint256 amount
    );
    
    event EmergencyWithdrawal(
        uint256 indexed projectId,
        address indexed client,
        uint256 amount
    );
    
    // ============ Modifiers ============
    
    modifier onlyClient(uint256 projectId) {
        require(projects[projectId].client == msg.sender, "Only client can call");
        _;
    }
    
    modifier onlyFreelancer(uint256 projectId) {
        bool isFreelancer = false;
        Project storage project = projects[projectId];
        for (uint256 i = 0; i < project.freelancers.length; i++) {
            if (project.freelancers[i].addr == msg.sender) {
                isFreelancer = true;
                break;
            }
        }
        require(isFreelancer, "Only freelancer can call");
        _;
    }
    
    modifier validProject(uint256 projectId) {
        require(projectId < _projectIdCounter, "Invalid project ID");
        require(projects[projectId].isActive, "Project is not active");
        _;
    }
    
    // ============ Constructor ============
    
    constructor() Ownable(msg.sender) {}
    
    // ============ Main Functions ============
    
    /**
     * @notice Create a new project with freelancers and milestones
     * @param _name Project name
     * @param _description Project description
     * @param _totalBudget Total budget for the project
     * @param _freelancerAddresses Array of freelancer addresses
     * @param _percentages Array of percentages (in basis points, must sum to 10000)
     * @param _milestoneDescriptions Array of milestone descriptions
     * @param _milestoneAmounts Array of milestone amounts
     * @param _deadline Project deadline timestamp
     */
    function createProject(
        string memory _name,
        string memory _description,
        uint256 _totalBudget,
        address payable[] memory _freelancerAddresses,
        uint256[] memory _percentages,
        string[] memory _milestoneDescriptions,
        uint256[] memory _milestoneAmounts,
        uint256 _deadline
    ) external whenNotPaused returns (uint256) {
        require(_freelancerAddresses.length > 0, "Need at least 1 freelancer");
        require(_freelancerAddresses.length == _percentages.length, "Mismatched freelancer data");
        require(_milestoneDescriptions.length > 0, "Need at least 1 milestone");
        require(_milestoneDescriptions.length == _milestoneAmounts.length, "Mismatched milestone data");
        require(_totalBudget > 0, "Budget must be > 0");
        require(_deadline > block.timestamp, "Deadline must be in future");
        
        // Validate percentages sum to 100%
        uint256 totalPercentage = 0;
        for (uint256 i = 0; i < _percentages.length; i++) {
            totalPercentage += _percentages[i];
        }
        require(totalPercentage == 10000, "Percentages must sum to 100%");
        
        // Validate milestone amounts sum to total budget
        uint256 totalMilestoneAmount = 0;
        for (uint256 i = 0; i < _milestoneAmounts.length; i++) {
            require(_milestoneAmounts[i] > 0, "Milestone amount must be > 0");
            totalMilestoneAmount += _milestoneAmounts[i];
        }
        require(totalMilestoneAmount == _totalBudget, "Milestone amounts must equal budget");
        
        uint256 projectId = _projectIdCounter++;
        Project storage newProject = projects[projectId];
        
        newProject.id = projectId;
        newProject.client = payable(msg.sender);
        newProject.name = _name;
        newProject.description = _description;
        newProject.totalBudget = _totalBudget;
        newProject.deadline = _deadline;
        newProject.isActive = true;
        newProject.createdTimestamp = block.timestamp;
        
        // Add freelancers
        for (uint256 i = 0; i < _freelancerAddresses.length; i++) {
            newProject.freelancers.push(Freelancer({
                addr: _freelancerAddresses[i],
                percentage: _percentages[i]
            }));
            freelancerProjects[_freelancerAddresses[i]].push(projectId);
        }
        
        // Add milestones
        for (uint256 i = 0; i < _milestoneDescriptions.length; i++) {
            newProject.milestones.push(Milestone({
                description: _milestoneDescriptions[i],
                amount: _milestoneAmounts[i],
                isComplete: false,
                isApproved: false,
                isRejected: false,
                feedback: "",
                completedTimestamp: 0
            }));
        }
        
        userProjects[msg.sender].push(projectId);
        
        emit ProjectCreated(projectId, msg.sender, _name, _totalBudget, _milestoneDescriptions.length);
        
        return projectId;
    }
    
    /**
     * @notice Client deposits funds into project escrow
     * @param projectId The project to deposit funds into
     */
    function depositFunds(uint256 projectId) 
        external 
        payable 
        validProject(projectId) 
        onlyClient(projectId) 
        nonReentrant 
    {
        require(msg.value > 0, "Must deposit some funds");
        
        Project storage project = projects[projectId];
        require(project.depositedAmount + msg.value <= project.totalBudget, "Exceeds project budget");
        
        project.depositedAmount += msg.value;
        
        emit FundsDeposited(projectId, msg.sender, msg.value, project.depositedAmount);
    }
    
    /**
     * @notice Freelancer marks a milestone as complete and ready for review
     * @param projectId The project ID
     * @param milestoneIndex The milestone to mark complete
     */
    function markMilestoneComplete(uint256 projectId, uint256 milestoneIndex)
        external
        validProject(projectId)
        onlyFreelancer(projectId)
    {
        Project storage project = projects[projectId];
        require(milestoneIndex < project.milestones.length, "Invalid milestone");
        
        Milestone storage milestone = project.milestones[milestoneIndex];
        require(!milestone.isComplete, "Already marked complete");
        require(!milestone.isApproved, "Already approved");
        
        milestone.isComplete = true;
        milestone.completedTimestamp = block.timestamp;
        
        emit MilestoneMarkedComplete(projectId, milestoneIndex, block.timestamp);
    }
    
    /**
     * @notice Client approves milestone and triggers payment distribution
     * @param projectId The project ID
     * @param milestoneIndex The milestone to approve
     */
    function approveMilestone(uint256 projectId, uint256 milestoneIndex)
        external
        validProject(projectId)
        onlyClient(projectId)
        nonReentrant
    {
        Project storage project = projects[projectId];
        require(milestoneIndex < project.milestones.length, "Invalid milestone");
        
        Milestone storage milestone = project.milestones[milestoneIndex];
        require(milestone.isComplete, "Milestone not marked complete");
        require(!milestone.isApproved, "Already approved");
        require(project.depositedAmount >= milestone.amount, "Insufficient funds deposited");
        
        milestone.isApproved = true;
        milestone.isRejected = false;
        
        // Distribute payments to freelancers
        _distributePayment(projectId, milestoneIndex);
        
        emit MilestoneApproved(projectId, milestoneIndex, milestone.amount);
    }
    
    /**
     * @notice Client rejects milestone with feedback
     * @param projectId The project ID
     * @param milestoneIndex The milestone to reject
     * @param feedback Rejection feedback
     */
    function rejectMilestone(
        uint256 projectId, 
        uint256 milestoneIndex,
        string memory feedback
    )
        external
        validProject(projectId)
        onlyClient(projectId)
    {
        Project storage project = projects[projectId];
        require(milestoneIndex < project.milestones.length, "Invalid milestone");
        
        Milestone storage milestone = project.milestones[milestoneIndex];
        require(milestone.isComplete, "Milestone not marked complete");
        require(!milestone.isApproved, "Already approved");
        
        milestone.isRejected = true;
        milestone.isComplete = false;
        milestone.feedback = feedback;
        
        emit MilestoneRejected(projectId, milestoneIndex, feedback);
    }
    
    /**
     * @notice Internal function to distribute payment to freelancers
     * @param projectId The project ID
     * @param milestoneIndex The milestone that was approved
     */
    function _distributePayment(uint256 projectId, uint256 milestoneIndex) internal {
        Project storage project = projects[projectId];
        Milestone storage milestone = project.milestones[milestoneIndex];
        
        uint256 totalAmount = milestone.amount;
        
        // Add each freelancer's share to their claimable balance
        for (uint256 i = 0; i < project.freelancers.length; i++) {
            Freelancer storage freelancer = project.freelancers[i];
            uint256 share = (totalAmount * freelancer.percentage) / 10000;
            freelancerBalances[freelancer.addr] += share;
        }
        
        project.paidAmount += totalAmount;
        
        emit PaymentDistributed(projectId, milestoneIndex, totalAmount);
    }
    
    /**
     * @notice Freelancer withdraws their accumulated balance
     */
    function withdrawBalance() external nonReentrant {
        uint256 balance = freelancerBalances[msg.sender];
        require(balance > 0, "No balance to withdraw");
        
        freelancerBalances[msg.sender] = 0;
        
        (bool success, ) = payable(msg.sender).call{value: balance}("");
        require(success, "Transfer failed");
        
        emit FundsWithdrawn(msg.sender, balance);
    }
    
    /**
     * @notice Emergency withdrawal for client (with timelock - only after deadline + 30 days)
     * @param projectId The project to withdraw from
     */
    function emergencyWithdraw(uint256 projectId) 
        external 
        onlyClient(projectId) 
        nonReentrant 
    {
        Project storage project = projects[projectId];
        require(block.timestamp > project.deadline + 30 days, "Timelock not expired");
        
        uint256 remainingFunds = project.depositedAmount - project.paidAmount;
        require(remainingFunds > 0, "No funds to withdraw");
        
        project.depositedAmount = project.paidAmount;
        project.isActive = false;
        
        (bool success, ) = project.client.call{value: remainingFunds}("");
        require(success, "Transfer failed");
        
        emit EmergencyWithdrawal(projectId, msg.sender, remainingFunds);
    }
    
    // ============ View Functions ============
    
    /**
     * @notice Get project details
     */
    function getProject(uint256 projectId) external view returns (
        uint256 id,
        address client,
        string memory name,
        string memory description,
        uint256 totalBudget,
        uint256 depositedAmount,
        uint256 paidAmount,
        uint256 deadline,
        bool isActive,
        uint256 createdTimestamp
    ) {
        Project storage project = projects[projectId];
        return (
            project.id,
            project.client,
            project.name,
            project.description,
            project.totalBudget,
            project.depositedAmount,
            project.paidAmount,
            project.deadline,
            project.isActive,
            project.createdTimestamp
        );
    }
    
    /**
     * @notice Get freelancers for a project
     */
    function getProjectFreelancers(uint256 projectId) external view returns (Freelancer[] memory) {
        return projects[projectId].freelancers;
    }
    
    /**
     * @notice Get milestones for a project
     */
    function getProjectMilestones(uint256 projectId) external view returns (Milestone[] memory) {
        return projects[projectId].milestones;
    }
    
    /**
     * @notice Get projects for a user (as client)
     */
    function getUserProjects(address user) external view returns (uint256[] memory) {
        return userProjects[user];
    }
    
    /**
     * @notice Get projects for a freelancer
     */
    function getFreelancerProjects(address freelancer) external view returns (uint256[] memory) {
        return freelancerProjects[freelancer];
    }
    
    /**
     * @notice Get balance for a freelancer
     */
    function getFreelancerBalance(address freelancer) external view returns (uint256) {
        return freelancerBalances[freelancer];
    }
    
    // ============ Admin Functions ============
    
    /**
     * @notice Pause contract in case of emergency
     */
    function pause() external onlyOwner {
        _pause();
    }
    
    /**
     * @notice Unpause contract
     */
    function unpause() external onlyOwner {
        _unpause();
    }
}
