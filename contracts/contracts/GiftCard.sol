// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract GiftCard {
    struct Card {
        address sender;
        address recipient;
        uint256 amount;
        string message;
        bool redeemed;
        uint256 createdAt;
    }

    Card[] public cards;
    mapping(address => uint256[]) private sent;
    mapping(address => uint256[]) private received;
    mapping(bytes32 => uint256) private codeToId;
    mapping(uint256 => bytes32) private idToCode;

    function send(address recipient, string calldata message) external payable returns (uint256) {
        require(msg.value > 0, "Amount required");
        uint256 id = cards.length;
        bytes32 code = keccak256(abi.encodePacked(block.timestamp, msg.sender, recipient, id));
        cards.push(Card(msg.sender, recipient, msg.value, message, false, block.timestamp));
        sent[msg.sender].push(id);
        received[recipient].push(id);
        codeToId[code] = id;
        idToCode[id] = code;
        return id;
    }

    function redeem(uint256 id) external {
        Card storage c = cards[id];
        require(c.recipient == msg.sender, "Not recipient");
        require(!c.redeemed, "Already redeemed");
        c.redeemed = true;
        payable(msg.sender).transfer(c.amount);
    }

    function getCard(uint256 id) external view returns (Card memory) {
        require(cards[id].sender == msg.sender || cards[id].recipient == msg.sender, "Not party");
        return cards[id];
    }
    function getMySent() external view returns (uint256[] memory) { return sent[msg.sender]; }
    function getMyReceived() external view returns (uint256[] memory) { return received[msg.sender]; }
    function totalCards() external view returns (uint256) { return cards.length; }
}
