import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';

const UNIT = 10n ** 6n;
const FAUCET = 10_000n * UNIT;

void describe('ConfidentialToken', async function () {
  const connection = await network.create();
  const { fhevm, viem } = connection;
  const [alice, bob, carol] = await viem.getWalletClients();
  const publicClient = await viem.getPublicClient();

  async function deploy() {
    return viem.deployContract('ConfidentialToken', ['Confidential USD', 'cUSD']);
  }
  type Token = Awaited<ReturnType<typeof deploy>>;

  async function balanceOf(token: Token, who: typeof alice) {
    return fhevm.helpers.decryptUint64({
      euint64: await token.read.balanceOf([who.account.address]),
      contractAddress: token.address,
      userAddress: who.account.address,
    });
  }

  async function send(token: Token, from: typeof alice, to: typeof alice, amount: bigint) {
    const enc = await fhevm.helpers.encryptUint64({
      value: amount,
      contractAddress: token.address,
      userAddress: from.account.address,
    });
    const hash = await token.write.transfer([to.account.address, enc.externalEuint64, enc.inputProof], {
      account: from.account,
    });
    return publicClient.waitForTransactionReceipt({ hash });
  }

  void it('gives 10,000 tokens on claim', async function () {
    const token = await deploy();
    await token.write.claim({ account: alice.account });
    assert.equal(await balanceOf(token, alice), FAUCET);
  });

  void it('blocks a second claim during the cooldown', async function () {
    const token = await deploy();
    await token.write.claim({ account: alice.account });
    await assert.rejects(token.write.claim({ account: alice.account }), /CooldownActive/);
  });

  void it('transfers an encrypted amount', async function () {
    const token = await deploy();
    await token.write.claim({ account: alice.account });

    await send(token, alice, bob, 250n * UNIT);

    assert.equal(await balanceOf(token, alice), FAUCET - 250n * UNIT);
    assert.equal(await balanceOf(token, bob), 250n * UNIT);
  });

  void it('sends 0 instead of reverting when the balance is too low', async function () {
    const token = await deploy();
    await token.write.claim({ account: alice.account });

    const receipt = await send(token, alice, bob, FAUCET + 1n);

    assert.equal(receipt.status, 'success'); // no revert, so nothing leaks
    assert.equal(await balanceOf(token, alice), FAUCET);
    assert.equal(await balanceOf(token, bob), 0n);
  });

  void it('does not let others decrypt your balance', async function () {
    const token = await deploy();
    await token.write.claim({ account: alice.account });

    await assert.rejects(
      fhevm.helpers.decryptUint64({
        euint64: await token.read.balanceOf([alice.account.address]),
        contractAddress: token.address,
        userAddress: carol.account.address,
      }),
    );
  });

  void it('rejects sending to yourself', async function () {
    const token = await deploy();
    await token.write.claim({ account: alice.account });
    await assert.rejects(send(token, alice, alice, 1n), /InvalidReceiver/);
  });

  void it('sets, reads and revokes an operator', async function () {
    const token = await deploy();
    const until = BigInt(Math.floor(Date.now() / 1000) + 3600);
    await token.write.setOperator([bob.account.address, Number(until)], { account: alice.account });

    assert.equal(await token.read.isOperator([alice.account.address, bob.account.address]), true);
    assert.equal(await token.read.isOperator([alice.account.address, carol.account.address]), false);

    await token.write.setOperator([bob.account.address, 0], { account: alice.account });
    assert.equal(await token.read.isOperator([alice.account.address, bob.account.address]), false);
  });

  void it('rejects transferFrom by a non-operator', async function () {
    const token = await deploy();
    await token.write.claim({ account: alice.account });
    // Any handle will do: the operator check comes first
    const handle = await token.read.balanceOf([alice.account.address]);
    await assert.rejects(
      token.write.transferFrom([alice.account.address, carol.account.address, handle], { account: bob.account }),
      /NotOperator/,
    );
  });

  void it("rejects transferFrom with a handle the operator can't use", async function () {
    const token = await deploy();
    await token.write.claim({ account: alice.account });
    await token.write.setOperator([bob.account.address, 2 ** 40], { account: alice.account });
    // Bob is an operator, but he is not allowed to use Alice's balance handle as an amount
    const aliceBalance = await token.read.balanceOf([alice.account.address]);
    await assert.rejects(
      token.write.transferFrom([alice.account.address, carol.account.address, aliceBalance], {
        account: bob.account,
      }),
      /AmountNotAllowed/,
    );
  });
});
