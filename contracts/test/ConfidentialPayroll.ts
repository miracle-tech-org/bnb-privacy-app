import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';
import { type Address, zeroHash } from 'viem';

const UNIT = 10n ** 6n;
const FAUCET = 10_000n * UNIT;

void describe('ConfidentialPayroll', async function () {
  const connection = await network.create();
  const { fhevm, viem } = connection;
  const wallets = await viem.getWalletClients();
  const [employer, bob, carol, auditor, stranger] = wallets;
  const publicClient = await viem.getPublicClient();

  async function setup() {
    const token = await viem.deployContract('ConfidentialToken', ['Confidential USD', 'cUSD']);
    const payroll = await viem.deployContract('ConfidentialPayroll', [token.address]);
    await token.write.claim({ account: employer.account });
    await token.write.setOperator([payroll.address, 2 ** 40], { account: employer.account });
    await payroll.write.createCompany(['Acme Labs'], { account: employer.account });
    return { token, payroll, companyId: 1n };
  }
  type Setup = Awaited<ReturnType<typeof setup>>;

  async function encrypt(payroll: Setup['payroll'], value: bigint) {
    return fhevm.helpers.encryptUint64({
      value,
      contractAddress: payroll.address,
      userAddress: employer.account.address,
    });
  }

  async function addEmployee(s: Setup, who: Address, salary: bigint) {
    const enc = await encrypt(s.payroll, salary);
    await s.payroll.write.addEmployee([s.companyId, who, enc.externalEuint64, enc.inputProof], {
      account: employer.account,
    });
  }

  async function decrypt(contract: Address, handle: `0x${string}`, user: typeof bob) {
    return fhevm.helpers.decryptUint64({ euint64: handle, contractAddress: contract, userAddress: user.account.address });
  }

  async function salaryOf(s: Setup, who: Address, as: typeof bob) {
    const { salary } = await s.payroll.read.getEmployee([s.companyId, who]);
    return decrypt(s.payroll.address, salary, as);
  }

  async function payslipOf(s: Setup, who: Address, as: typeof bob) {
    const { lastPayslip: payslip } = await s.payroll.read.getEmployee([s.companyId, who]);
    return decrypt(s.payroll.address, payslip, as);
  }

  async function tokenBalance(s: Setup, who: typeof bob) {
    return decrypt(s.token.address, await s.token.read.balanceOf([who.account.address]), who);
  }

  async function run(s: Setup, from: bigint, to: bigint) {
    const hash = await s.payroll.write.runPayroll([s.companyId, from, to], { account: employer.account });
    return publicClient.waitForTransactionReceipt({ hash });
  }

  // ------------------------------------------------------------------ companies & staff

  void it('creates a company owned by the caller', async function () {
    const s = await setup();
    const { owner, auditor: auditorAddr, name, runCount, employeeCount: count } = await s.payroll.read.getCompany([s.companyId]);
    assert.equal(owner.toLowerCase(), employer.account.address.toLowerCase());
    assert.equal(auditorAddr, '0x0000000000000000000000000000000000000000');
    assert.equal(name, 'Acme Labs');
    assert.equal(runCount, 0);
    assert.equal(count, 0n);
    assert.deepEqual(await s.payroll.read.companiesOwnedBy([employer.account.address]), [1n]);
  });

  void it('only the owner can manage the company', async function () {
    const s = await setup();
    const enc = await fhevm.helpers.encryptUint64({
      value: 1n,
      contractAddress: s.payroll.address,
      userAddress: stranger.account.address,
    });
    await assert.rejects(
      s.payroll.write.addEmployee([s.companyId, bob.account.address, enc.externalEuint64, enc.inputProof], {
        account: stranger.account,
      }),
      /NotOwner/,
    );
    await assert.rejects(s.payroll.write.runPayroll([s.companyId, 0n, 1n], { account: stranger.account }), /NotOwner/);
    await assert.rejects(
      s.payroll.write.setAuditor([s.companyId, stranger.account.address], { account: stranger.account }),
      /NotOwner/,
    );
  });

  void it('stores encrypted salaries the employer and the employee can read', async function () {
    const s = await setup();
    await addEmployee(s, bob.account.address, 3_000n * UNIT);

    assert.equal(await salaryOf(s, bob.account.address, employer), 3_000n * UNIT);
    assert.equal(await salaryOf(s, bob.account.address, bob), 3_000n * UNIT);
    assert.deepEqual(await s.payroll.read.companiesEmploying([bob.account.address]), [1n]);
  });

  void it("keeps salaries secret from co-workers, the auditor and strangers", async function () {
    const s = await setup();
    await s.payroll.write.setAuditor([s.companyId, auditor.account.address], { account: employer.account });
    await addEmployee(s, bob.account.address, 3_000n * UNIT);
    await addEmployee(s, carol.account.address, 4_500n * UNIT);

    for (const outsider of [carol, auditor, stranger]) {
      await assert.rejects(salaryOf(s, bob.account.address, outsider), `${outsider.account.address} read Bob's salary`);
    }
  });

  void it('rejects bad employees', async function () {
    const s = await setup();
    await addEmployee(s, bob.account.address, 1n);
    const enc = await encrypt(s.payroll, 1n);
    const args = (who: Address) => [s.companyId, who, enc.externalEuint64, enc.inputProof] as const;
    await assert.rejects(s.payroll.write.addEmployee(args(bob.account.address), { account: employer.account }), /AlreadyEmployed/);
    await assert.rejects(
      s.payroll.write.addEmployee(args(employer.account.address), { account: employer.account }),
      /InvalidEmployee/,
    );
  });

  // ------------------------------------------------------------------ totals & auditor

  void it('keeps an encrypted total the auditor can read, through add, update and remove', async function () {
    const s = await setup();
    await s.payroll.write.setAuditor([s.companyId, auditor.account.address], { account: employer.account });
    await addEmployee(s, bob.account.address, 3_000n * UNIT);
    await addEmployee(s, carol.account.address, 4_500n * UNIT);

    const total = async (as: typeof bob) => {
      const [salaries] = await s.payroll.read.getTotals([s.companyId]);
      return decrypt(s.payroll.address, salaries, as);
    };
    assert.equal(await total(auditor), 7_500n * UNIT);
    assert.equal(await total(employer), 7_500n * UNIT);

    const enc = await encrypt(s.payroll, 3_500n * UNIT);
    await s.payroll.write.updateSalary([s.companyId, bob.account.address, enc.externalEuint64, enc.inputProof], {
      account: employer.account,
    });
    assert.equal(await total(auditor), 8_000n * UNIT);
    assert.equal(await salaryOf(s, bob.account.address, bob), 3_500n * UNIT);

    await s.payroll.write.removeEmployee([s.companyId, carol.account.address], { account: employer.account });
    assert.equal(await total(auditor), 3_500n * UNIT);
    assert.deepEqual(
      (await s.payroll.read.getStaff([s.companyId])).map((a) => a.toLowerCase()),
      [bob.account.address.toLowerCase()],
    );

    // Employees can't read the total
    await assert.rejects(total(bob));
  });

  void it('gives a newly set auditor access to existing totals', async function () {
    const s = await setup();
    await addEmployee(s, bob.account.address, 1_000n * UNIT);
    await s.payroll.write.setAuditor([s.companyId, auditor.account.address], { account: employer.account });
    const [salaries] = await s.payroll.read.getTotals([s.companyId]);
    assert.equal(await decrypt(s.payroll.address, salaries, auditor), 1_000n * UNIT);
  });

  // ------------------------------------------------------------------ payroll runs

  void it('pays everyone their salary in one run', async function () {
    const s = await setup();
    await s.payroll.write.setAuditor([s.companyId, auditor.account.address], { account: employer.account });
    await addEmployee(s, bob.account.address, 3_000n * UNIT);
    await addEmployee(s, carol.account.address, 4_500n * UNIT);

    await run(s, 0n, 2n);

    assert.equal(await tokenBalance(s, bob), 3_000n * UNIT);
    assert.equal(await tokenBalance(s, carol), 4_500n * UNIT);
    assert.equal(await tokenBalance(s, employer), FAUCET - 7_500n * UNIT);
    assert.equal(await payslipOf(s, bob.account.address, bob), 3_000n * UNIT);
    assert.equal(await payslipOf(s, carol.account.address, employer), 4_500n * UNIT);
    await assert.rejects(payslipOf(s, carol.account.address, bob)); // Bob can't see Carol's payslip

    const [, paid] = await s.payroll.read.getTotals([s.companyId]);
    assert.equal(await decrypt(s.payroll.address, paid, auditor), 7_500n * UNIT);
    const { lastRunAt, runCount } = await s.payroll.read.getCompany([s.companyId]);
    assert.equal(runCount, 1);
    assert.ok(lastRunAt > 0n);
  });

  void it('pays 0 (without reverting) to whoever the employer can no longer afford', async function () {
    const s = await setup();
    await addEmployee(s, bob.account.address, 6_000n * UNIT);
    await addEmployee(s, carol.account.address, 6_000n * UNIT); // 12,000 > 10,000 available

    const receipt = await run(s, 0n, 2n);
    assert.equal(receipt.status, 'success');
    assert.equal(await payslipOf(s, bob.account.address, bob), 6_000n * UNIT);
    assert.equal(await payslipOf(s, carol.account.address, carol), 0n);
    assert.equal(await tokenBalance(s, employer), 4_000n * UNIT);
  });

  void it('fails cleanly if the payroll contract is not an operator', async function () {
    const s = await setup();
    await addEmployee(s, bob.account.address, 1n);
    await s.token.write.setOperator([s.payroll.address, 0], { account: employer.account });
    await assert.rejects(run(s, 0n, 1n), /NotOperator/);
  });

  void it('runs payroll in batches and counts one run per pay period', async function () {
    const s = await setup();
    await addEmployee(s, bob.account.address, 100n * UNIT);
    await addEmployee(s, carol.account.address, 200n * UNIT);
    await addEmployee(s, stranger.account.address, 300n * UNIT);

    await run(s, 0n, 2n);
    await run(s, 2n, 3n);
    await assert.rejects(run(s, 2n, 4n), /InvalidRange/);

    assert.equal(await tokenBalance(s, stranger), 300n * UNIT);
    const { runCount } = await s.payroll.read.getCompany([s.companyId]);
    assert.equal(runCount, 1);

    await run(s, 0n, 3n);
    assert.equal(await tokenBalance(s, bob), 200n * UNIT);
    const { runCount: runCount2 } = await s.payroll.read.getCompany([s.companyId]);
    assert.equal(runCount2, 2);
  });

  void it('measures FHE cost per employee to size payroll batches', async function () {
    const s = await setup();
    const n = 6;
    for (let i = 0; i < n; i++) await addEmployee(s, wallets[5 + i].account.address, 10n * UNIT);

    const one = await run(s, 0n, 1n);
    const all = await run(s, 0n, BigInt(n));
    const hcuOne = await fhevm.computeTransactionHCU(one.transactionHash);
    const hcuAll = await fhevm.computeTransactionHCU(all.transactionHash);

    const perEmployee = (hcuAll.globalHCU - hcuOne.globalHCU) / (n - 1);
    const depthPerEmployee = (hcuAll.maxHCUDepth - hcuOne.maxHCUDepth) / (n - 1);
    // Zama per-transaction limits: 20,000,000 HCU in total and 5,000,000 HCU of sequential depth.
    const fitByTotal = Math.floor((20_000_000 - hcuOne.globalHCU) / perEmployee) + 1;
    const fitByDepth = Math.floor((5_000_000 - hcuOne.maxHCUDepth) / depthPerEmployee) + 1;
    console.log(
      `      HCU: ${hcuOne.globalHCU} for 1 employee (depth ${hcuOne.maxHCUDepth}); ` +
        `+${perEmployee} per extra employee (depth +${depthPerEmployee}). ` +
        `Fits ~${Math.min(fitByTotal, fitByDepth)} per transaction.`,
    );
    assert.ok(Math.min(fitByTotal, fitByDepth) >= 5, 'a batch of 5 must fit in one transaction');
  });

  void it('employee and auditor indexes point to the right companies', async function () {
    const s = await setup();
    await s.payroll.write.createCompany(['Second Co'], { account: employer.account });
    await s.payroll.write.setAuditor([2n, auditor.account.address], { account: employer.account });
    const enc = await encrypt(s.payroll, 1n);
    await s.payroll.write.addEmployee([2n, bob.account.address, enc.externalEuint64, enc.inputProof], {
      account: employer.account,
    });
    assert.deepEqual(await s.payroll.read.companiesEmploying([bob.account.address]), [2n]);
    assert.deepEqual(await s.payroll.read.companiesAudited([auditor.account.address]), [2n]);
    const { salary } = await s.payroll.read.getEmployee([1n, bob.account.address]);
    assert.equal(salary, zeroHash);
  });
});
