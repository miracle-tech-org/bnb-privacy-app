// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Confidential test token (cUSD)
/// @notice A token whose balances and transfer amounts are encrypted with Zama FHE.
///         Everyone can see THAT a transfer happened (sender and receiver addresses),
///         but only the sender and receiver can decrypt HOW MUCH, and only owners can read their balance.
/// @dev Operators (like ERC-7984): a holder can let a contract, such as ConfidentialPayroll,
///      move encrypted amounts from their balance until a chosen time.
///      Works on the local Hardhat node (mock FHE), BSC testnet and BSC mainnet thanks to ZamaMultiChainConfig.
contract ConfidentialToken is ZamaMultiChainConfig {
    string public name;
    string public symbol;
    uint8 public constant decimals = 6;

    /// @notice Free test tokens per claim (10,000 tokens with 6 decimals). Public on purpose: it's a test faucet.
    uint64 public constant FAUCET_AMOUNT = 10_000 * 10 ** 6;
    uint256 public constant FAUCET_COOLDOWN = 1 days;

    mapping(address account => euint64) private _balances;
    mapping(address account => uint256) public lastClaimAt;
    mapping(address holder => mapping(address operator => uint48 until)) private _operators;

    /// @notice No amount in the event: the amount is private.
    event ConfidentialTransfer(address indexed from, address indexed to);
    event OperatorSet(address indexed holder, address indexed operator, uint48 until);
    event Claimed(address indexed to);

    error CooldownActive(uint256 nextClaimAt);
    error InvalidReceiver();
    error NotOperator(address holder, address spender);
    error AmountNotAllowed();

    constructor(string memory name_, string memory symbol_) {
        name = name_;
        symbol = symbol_;
    }

    // ---------------------------------------------------------------- views

    /// @notice Encrypted balance handle. Only the owner (and this contract) may decrypt it.
    function balanceOf(address account) external view returns (euint64) {
        return _balances[account];
    }

    function isOperator(address holder, address spender) public view returns (bool) {
        return holder == spender || block.timestamp <= _operators[holder][spender];
    }

    function operatorUntil(address holder, address operator) external view returns (uint48) {
        return _operators[holder][operator];
    }

    // ---------------------------------------------------------------- actions

    /// @notice Get free test tokens, once per cooldown period.
    function claim() external {
        uint256 last = lastClaimAt[msg.sender];
        if (last != 0 && block.timestamp < last + FAUCET_COOLDOWN) revert CooldownActive(last + FAUCET_COOLDOWN);
        lastClaimAt[msg.sender] = block.timestamp;

        _setBalance(msg.sender, FHE.add(_balances[msg.sender], FHE.asEuint64(FAUCET_AMOUNT)));
        emit Claimed(msg.sender);
    }

    /// @notice Let `operator` move encrypted amounts from your balance until `until` (unix time). 0 revokes.
    function setOperator(address operator, uint48 until) external {
        _operators[msg.sender][operator] = until;
        emit OperatorSet(msg.sender, operator, until);
    }

    /// @notice Send an encrypted amount, created in the browser with the Zama SDK.
    function transfer(address to, externalEuint64 encryptedAmount, bytes calldata inputProof)
        external
        returns (euint64 sent)
    {
        euint64 amount = FHE.fromExternal(encryptedAmount, inputProof);
        sent = _transfer(msg.sender, to, amount);
    }

    /// @notice Move an encrypted amount on behalf of `from`. The caller must be an operator of `from`
    ///         and must be allowed to use the `amount` handle (FHE ACL).
    /// @return sent The amount actually moved (0 if `from` had too little). The caller may decrypt it.
    function transferFrom(address from, address to, euint64 amount) external returns (euint64 sent) {
        if (!isOperator(from, msg.sender)) revert NotOperator(from, msg.sender);
        if (!FHE.isSenderAllowed(amount)) revert AmountNotAllowed();
        sent = _transfer(from, to, amount);
        FHE.allow(sent, msg.sender);
    }

    // ---------------------------------------------------------------- internal

    /// @dev If `from` has too little, 0 is sent instead of reverting. A revert would leak
    ///      "balance < amount" to everyone watching the chain.
    function _transfer(address from, address to, euint64 amount) private returns (euint64 sent) {
        if (to == address(0) || to == from) revert InvalidReceiver();

        euint64 fromBalance = _balances[from];
        ebool canPay = FHE.le(amount, fromBalance);
        sent = FHE.select(canPay, amount, FHE.asEuint64(0));

        _setBalance(from, FHE.sub(fromBalance, sent));
        _setBalance(to, FHE.add(_balances[to], sent));

        // Sender and receiver may both decrypt the amount actually sent
        FHE.allowThis(sent);
        FHE.allow(sent, from);
        FHE.allow(sent, to);

        emit ConfidentialTransfer(from, to);
    }

    function _setBalance(address account, euint64 value) private {
        _balances[account] = value;
        FHE.allowThis(value); // the contract must keep using it in later transfers
        FHE.allow(value, account); // only the owner can decrypt their balance
    }
}
