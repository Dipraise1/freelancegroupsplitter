# FreelanceSplit Architecture

## Overview

FreelanceSplit is a decentralized application (DApp) designed to automate payment distribution for freelance projects. It ensures trust and transparency between clients and freelancers through smart contracts.

## Tech Stack

- **Blockchain**: Ethereum (Sepolia Testnet)
- **Smart Contract**: Solidity ^0.8.20
- **Frontend**: Next.js 14, TypeScript, TailwindCSS
- **Web3 Integration**: Wagmi, Viem, RainbowKit
- **Deployment**: Hardhat

## Smart Contract Architecture

```mermaid
classDiagram
    class FreelanceSplit {
        +struct Project
        +struct Freelancer
        +struct Milestone
        +mapping projects
        +mapping freelancerBalances

        +createProject()
        +depositFunds()
        +approveMilestone()
        +withdrawBalance()
        +emergencyWithdraw()
    }

    class Project {
        +uint256 id
        +address client
        +uint256 totalBudget
        +uint256 depositedAmount
        +Freelancer[] freelancers
        +Milestone[] milestones
        +bool isActive
    }

    class Milestone {
        +string description
        +uint256 amount
        +bool isComplete
        +bool isApproved
    }

    FreelanceSplit *-- Project
    Project *-- Milestone
```

## Data Flow

1. **Project Creation**
   - Client submits project details (budget, freelancers, milestones).
   - Smart contract validates splits sum to 100% and milestones match budget.
   - `ProjectCreated` event emitted.

2. **Funding**
   - Client calls `depositFunds` with ETH.
   - Funds held in contract escrow.

3. **Milestone Workflow**
   - Freelancer marks milestone as complete (`markMilestoneComplete`).
   - Client reviews and approves (`approveMilestone`).
   - Contract automatically calculates splits and updates `freelancerBalances`.

4. **Withdrawal**
   - Freelancer calls `withdrawBalance`.
   - Contract transfers ETH to their wallet.

## Security Features

- **ReentrancyGuard**: Prevents reentrancy attacks on all payable/transfer functions.
- **Pausable**: Allows admin to pause contract in emergencies.
- **Pull over Push**: Payments are stored as claimable balances rather than auto-sent, reducing gas costs and preventing DOS attacks.
- **Emergency Withdraw**: Clients can recover funds after a timelock if freelancers abandon the project.
