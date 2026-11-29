// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title SelloRegistry
/// @notice On-chain registry of OFFICIAL Sello artwork collections (HTS NFT tokens).
/// Anyone can create an NFT named like a real artist; only collections registered here by
/// Sello are official. The public verification page checks this contract before showing a
/// certificate as authentic.
contract SelloRegistry {
    address public immutable owner;

    struct Collection {
        string artist;
        uint64 registeredAt;
        bool active;
    }

    mapping(address => Collection) private collections;
    uint256 public totalCollections;

    event CollectionRegistered(address indexed token, string artist);
    event CollectionRevoked(address indexed token);

    error NotOwner();

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    function register(address token, string calldata artist) external onlyOwner {
        if (!collections[token].active) totalCollections += 1;
        collections[token] = Collection(artist, uint64(block.timestamp), true);
        emit CollectionRegistered(token, artist);
    }

    function revoke(address token) external onlyOwner {
        if (collections[token].active) totalCollections -= 1;
        collections[token].active = false;
        emit CollectionRevoked(token);
    }

    function isOfficial(address token) external view returns (bool official, string memory artist, uint64 registeredAt) {
        Collection storage c = collections[token];
        return (c.active, c.artist, c.registeredAt);
    }
}
