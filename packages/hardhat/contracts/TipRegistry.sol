// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

contract TipRegistry {
    enum TipResult {
        Pending,
        Won,
        Lost,
        Void,
        Refunded
    }

    struct TipRecord {
        bytes32 tipHash;
        string matchName;
        string tip;
        uint256 probability;
        uint256 oddsBps;
        uint64 matchAt;
        uint64 publishedAt;
        address publisher;
        TipResult result;
    }

    bytes32[] private tipIds;
    mapping(bytes32 => TipRecord) private tips;

    event TipPublished(
        bytes32 indexed tipId,
        bytes32 indexed tipHash,
        address indexed publisher,
        string matchName,
        string tip,
        uint256 probability,
        uint256 oddsBps,
        uint64 matchAt
    );

    event TipResultUpdated(
        bytes32 indexed tipId,
        address indexed publisher,
        TipResult result
    );

    function publishTip(
        bytes32 tipId,
        bytes32 tipHash,
        string calldata matchName,
        string calldata tip,
        uint256 probability,
        uint256 oddsBps,
        uint64 matchAt
    ) external {
        require(tips[tipId].publishedAt == 0, "Tip already published");
        require(probability <= 100, "Invalid probability");
        require(oddsBps >= 100, "Invalid odds");
        require(matchAt > 0, "Invalid match time");
        require(bytes(matchName).length > 0, "Invalid match");
        require(bytes(tip).length > 0, "Invalid tip");

        tips[tipId] = TipRecord({
            tipHash: tipHash,
            matchName: matchName,
            tip: tip,
            probability: probability,
            oddsBps: oddsBps,
            matchAt: matchAt,
            publishedAt: uint64(block.timestamp),
            publisher: msg.sender,
            result: TipResult.Pending
        });
        tipIds.push(tipId);
        emit TipPublished(tipId, tipHash, msg.sender, matchName, tip, probability, oddsBps, matchAt);
    }

    function updateTipResult(bytes32 tipId, TipResult result) external {
        require(tips[tipId].publishedAt != 0, "Tip not found");
        require(tips[tipId].publisher == msg.sender, "Only publisher can set result");
        require(tips[tipId].result == TipResult.Pending, "Result already finalized");
        require(result != TipResult.Pending, "Invalid result");

        tips[tipId].result = result;
        emit TipResultUpdated(tipId, msg.sender, result);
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
