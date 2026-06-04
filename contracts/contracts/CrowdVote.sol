// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract CrowdVote {
    struct Poll {
        address creator;
        string question;
        string[] options;
        uint256[] votes;
        uint256 deadline;
        uint256 totalVotes;
        uint256 createdAt;
    }

    Poll[] public polls;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(address => uint256[]) private myPolls;

    function create(string calldata question, string[] calldata options, uint256 durationHours) external returns (uint256) {
        require(options.length >= 2 && options.length <= 8, "2-8 options");
        uint256 id = polls.length;
        uint256[] memory voteArr = new uint256[](options.length);
        polls.push(Poll(msg.sender, question, options, voteArr, block.timestamp + durationHours * 1 hours, 0, block.timestamp));
        myPolls[msg.sender].push(id);
        return id;
    }

    function vote(uint256 pollId, uint256 optionIndex) external {
        Poll storage p = polls[pollId];
        require(block.timestamp < p.deadline, "Ended");
        require(!hasVoted[pollId][msg.sender], "Already voted");
        require(optionIndex < p.options.length, "Invalid option");
        hasVoted[pollId][msg.sender] = true;
        p.votes[optionIndex]++;
        p.totalVotes++;
    }

    function getPoll(uint256 id) external view returns (Poll memory) { return polls[id]; }
    function getMyPolls() external view returns (uint256[] memory) { return myPolls[msg.sender]; }
    function getRecent(uint256 count) external view returns (Poll[] memory) {
        uint256 total = polls.length;
        uint256 n = count > total ? total : count;
        Poll[] memory result = new Poll[](n);
        for (uint256 i = 0; i < n; i++) result[i] = polls[total - 1 - i];
        return result;
    }
    function totalPolls() external view returns (uint256) { return polls.length; }
}
