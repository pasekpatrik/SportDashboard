// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

contract TipRegistry {
    struct TipRecord {
        bytes32 tipHash;
        string matchName;
        string pick;
        uint256 probability;
        uint64 publishedAt;
        address publisher;
    }

    bytes32[] private tipIds;
    mapping(bytes32 => TipRecord) private tips;

    event TipPublished(
        bytes32 indexed tipId,
        bytes32 indexed tipHash,
        address indexed publisher,
        string matchName,
        string pick,
        uint256 probability
    );

    function publishTip(
        bytes32 tipId,
        bytes32 tipHash,
        string calldata matchName,
        string calldata pick,
        uint256 probability
    ) external {
        require(tips[tipId].publishedAt == 0, "Tip already published");
        require(probability <= 100, "Invalid probability");

        tips[tipId] = TipRecord({
            tipHash: tipHash,
            matchName: matchName,
            pick: pick,
            probability: probability,
            publishedAt: uint64(block.timestamp),
            publisher: msg.sender
        });
        tipIds.push(tipId);

        emit TipPublished(tipId, tipHash, msg.sender, matchName, pick, probability);
    }

    function getTip(bytes32 tipId) external view returns (TipRecord memory) {
        return tips[tipId];
    }

    function getTipCount() external view returns (uint256) {
        return tipIds.length;
    }

    function getTipId(uint256 index) external view returns (bytes32) {
        return tipIds[index];
    }
}
