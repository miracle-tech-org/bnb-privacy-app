// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IConfidentialToken {
    function transferFrom(address from, address to, euint64 amount) external returns (euint64 sent);
}

/// @title Confidential payroll
/// @notice Companies pay their staff in a confidential token. Salaries, payslips and totals are encrypted.
///
///   Who can decrypt what:
///   | Value                     | Employer | That employee | Auditor | Everyone else |
///   |---------------------------|----------|---------------|---------|---------------|
///   | One employee's salary     | yes      | yes           | no      | no            |
///   | One employee's payslip    | yes      | yes           | no      | no            |
///   | Monthly payroll total     | yes      | no            | yes     | no            |
///   | Total paid so far         | yes      | no            | yes     | no            |
///
///   Public on purpose: company names, who works where, how many employees, when payroll ran.
///
/// @dev The employer must first call `token.setOperator(payroll, until)` so this contract can move
///      encrypted amounts from the employer's balance. If the employer has too little for someone,
///      that person receives 0 (the token never reverts on balance, so nothing leaks).
contract ConfidentialPayroll is ZamaMultiChainConfig {
    struct Company {
        address owner;
        address auditor;
        string name;
        uint64 createdAt;
        uint64 lastRunAt;
        uint32 runCount;
    }

    struct Employee {
        bool active;
        uint64 addedAt;
        uint64 lastPaidAt;
        euint64 salary; // per pay period, encrypted
        euint64 lastPayslip; // amount actually received in the last run, encrypted
    }

    /// @notice Most employees one company can have (keeps every loop bounded).
    uint256 public constant MAX_EMPLOYEES = 100;

    IConfidentialToken public immutable token;

    uint256 public companyCount;
    mapping(uint256 companyId => Company) private _companies;
    mapping(uint256 companyId => address[]) private _staff;
    mapping(uint256 companyId => mapping(address employee => uint256 indexPlusOne)) private _staffIndex;
    mapping(uint256 companyId => mapping(address employee => Employee)) private _employees;
    mapping(uint256 companyId => euint64) private _totalSalaries;
    mapping(uint256 companyId => euint64) private _totalPaid;

    mapping(address owner => uint256[]) private _ownedCompanies;
    mapping(address employee => uint256[]) private _employerCompanies;
    mapping(address auditor => uint256[]) private _auditedCompanies;

    // Events never carry amounts.
    event CompanyCreated(uint256 indexed companyId, address indexed owner, string name);
    event AuditorSet(uint256 indexed companyId, address indexed auditor);
    event EmployeeAdded(uint256 indexed companyId, address indexed employee);
    event SalaryUpdated(uint256 indexed companyId, address indexed employee);
    event EmployeeRemoved(uint256 indexed companyId, address indexed employee);
    event EmployeePaid(uint256 indexed companyId, uint32 indexed runId, address indexed employee);
    event PayrollRun(uint256 indexed companyId, uint32 indexed runId, uint256 from, uint256 to);

    error NotOwner();
    error UnknownCompany();
    error EmptyName();
    error InvalidEmployee();
    error AlreadyEmployed();
    error NotEmployed();
    error TooManyEmployees();
    error InvalidRange();

    constructor(IConfidentialToken token_) {
        token = token_;
    }

    modifier onlyOwner(uint256 companyId) {
        if (companyId == 0 || companyId > companyCount) revert UnknownCompany();
        if (_companies[companyId].owner != msg.sender) revert NotOwner();
        _;
    }

    // ============================================================ employer actions

    function createCompany(string calldata name) external returns (uint256 companyId) {
        if (bytes(name).length == 0 || bytes(name).length > 64) revert EmptyName();
        companyId = ++companyCount;
        _companies[companyId] = Company({
            owner: msg.sender,
            auditor: address(0),
            name: name,
            createdAt: uint64(block.timestamp),
            lastRunAt: 0,
            runCount: 0
        });
        _ownedCompanies[msg.sender].push(companyId);
        emit CompanyCreated(companyId, msg.sender, name);
    }

    /// @notice Give an auditor read access to the TOTALS only (never to individual salaries). address(0) removes.
    function setAuditor(uint256 companyId, address auditor) external onlyOwner(companyId) {
        _companies[companyId].auditor = auditor;
        if (auditor != address(0)) {
            _auditedCompanies[auditor].push(companyId);
            // Grant access to the current totals; later totals are granted as they change
            if (FHE.isInitialized(_totalSalaries[companyId])) FHE.allow(_totalSalaries[companyId], auditor);
            if (FHE.isInitialized(_totalPaid[companyId])) FHE.allow(_totalPaid[companyId], auditor);
        }
        emit AuditorSet(companyId, auditor);
    }

    /// @param encryptedSalary Salary per pay period, encrypted in the employer's browser for this contract.
    function addEmployee(uint256 companyId, address employee, externalEuint64 encryptedSalary, bytes calldata proof)
        external
        onlyOwner(companyId)
    {
        if (employee == address(0) || employee == msg.sender) revert InvalidEmployee();
        if (_staffIndex[companyId][employee] != 0) revert AlreadyEmployed();
        if (_staff[companyId].length >= MAX_EMPLOYEES) revert TooManyEmployees();

        euint64 salary = FHE.fromExternal(encryptedSalary, proof);

        Employee storage e = _employees[companyId][employee];
        bool firstTime = e.addedAt == 0;
        e.active = true;
        e.addedAt = uint64(block.timestamp);
        _setSalary(companyId, employee, e, salary);

        _staff[companyId].push(employee);
        _staffIndex[companyId][employee] = _staff[companyId].length;
        if (firstTime) _employerCompanies[employee].push(companyId);

        _setTotalSalaries(companyId, FHE.add(_totalSalaries[companyId], salary));
        emit EmployeeAdded(companyId, employee);
    }

    function updateSalary(uint256 companyId, address employee, externalEuint64 encryptedSalary, bytes calldata proof)
        external
        onlyOwner(companyId)
    {
        Employee storage e = _employees[companyId][employee];
        if (!e.active) revert NotEmployed();

        euint64 oldSalary = e.salary;
        euint64 newSalary = FHE.fromExternal(encryptedSalary, proof);
        _setSalary(companyId, employee, e, newSalary);

        _setTotalSalaries(companyId, FHE.add(FHE.sub(_totalSalaries[companyId], oldSalary), newSalary));
        emit SalaryUpdated(companyId, employee);
    }

    function removeEmployee(uint256 companyId, address employee) external onlyOwner(companyId) {
        uint256 indexPlusOne = _staffIndex[companyId][employee];
        if (indexPlusOne == 0) revert NotEmployed();

        Employee storage e = _employees[companyId][employee];
        _setTotalSalaries(companyId, FHE.sub(_totalSalaries[companyId], e.salary));
        e.active = false;

        // Swap-and-pop from the staff list
        address[] storage staff = _staff[companyId];
        address last = staff[staff.length - 1];
        staff[indexPlusOne - 1] = last;
        _staffIndex[companyId][last] = indexPlusOne;
        staff.pop();
        delete _staffIndex[companyId][employee];

        emit EmployeeRemoved(companyId, employee);
    }

    /// @notice Pay employees [from, to) of the staff list. Use several batches for large teams:
    ///         FHE work per transaction is limited. A run with from == 0 starts a new pay period.
    function runPayroll(uint256 companyId, uint256 from, uint256 to) external onlyOwner(companyId) {
        address[] storage staff = _staff[companyId];
        if (from >= to || to > staff.length) revert InvalidRange();

        Company storage c = _companies[companyId];
        if (from == 0) c.runCount += 1;
        uint32 runId = c.runCount;
        c.lastRunAt = uint64(block.timestamp);

        euint64 paid = _totalPaid[companyId];
        for (uint256 i = from; i < to; i++) {
            address who = staff[i];
            Employee storage e = _employees[companyId][who];

            FHE.allowTransient(e.salary, address(token)); // let the token read the salary, for this tx only
            euint64 sent = token.transferFrom(c.owner, who, e.salary);

            e.lastPayslip = sent; // token already allowed employer, employee and this contract
            e.lastPaidAt = uint64(block.timestamp);
            paid = FHE.add(paid, sent);
            emit EmployeePaid(companyId, runId, who);
        }
        _setTotalPaid(companyId, paid);
        emit PayrollRun(companyId, runId, from, to);
    }

    // ============================================================ views

    struct CompanyInfo {
        address owner;
        address auditor;
        string name;
        uint64 createdAt;
        uint64 lastRunAt;
        uint32 runCount;
        uint256 employeeCount;
    }

    struct EmployeeInfo {
        bool active;
        uint64 addedAt;
        uint64 lastPaidAt;
        euint64 salary;
        euint64 lastPayslip;
    }

    function getCompany(uint256 companyId) external view returns (CompanyInfo memory info) {
        Company storage c = _companies[companyId];
        info.owner = c.owner;
        info.auditor = c.auditor;
        info.name = c.name;
        info.createdAt = c.createdAt;
        info.lastRunAt = c.lastRunAt;
        info.runCount = c.runCount;
        info.employeeCount = _staff[companyId].length;
    }

    function getStaff(uint256 companyId) external view returns (address[] memory) {
        return _staff[companyId];
    }

    function getEmployee(uint256 companyId, address employee) external view returns (EmployeeInfo memory) {
        Employee storage e = _employees[companyId][employee];
        return EmployeeInfo(e.active, e.addedAt, e.lastPaidAt, e.salary, e.lastPayslip);
    }

    /// @return totalSalaries Sum of current salaries (one pay period). Employer and auditor may decrypt.
    /// @return totalPaid Everything paid out so far. Employer and auditor may decrypt.
    function getTotals(uint256 companyId) external view returns (euint64 totalSalaries, euint64 totalPaid) {
        return (_totalSalaries[companyId], _totalPaid[companyId]);
    }

    function companiesOwnedBy(address owner) external view returns (uint256[] memory) {
        return _ownedCompanies[owner];
    }

    /// @dev Includes companies the person has left; check `getEmployee(...).active`.
    function companiesEmploying(address employee) external view returns (uint256[] memory) {
        return _employerCompanies[employee];
    }

    /// @dev Includes companies whose auditor changed since; check `getCompany(...).auditor`.
    function companiesAudited(address auditor) external view returns (uint256[] memory) {
        return _auditedCompanies[auditor];
    }

    // ============================================================ internal

    function _setSalary(uint256 companyId, address employee, Employee storage e, euint64 salary) private {
        e.salary = salary;
        FHE.allowThis(salary);
        FHE.allow(salary, _companies[companyId].owner);
        FHE.allow(salary, employee);
    }

    function _setTotalSalaries(uint256 companyId, euint64 total) private {
        _totalSalaries[companyId] = total;
        _shareTotal(companyId, total);
    }

    function _setTotalPaid(uint256 companyId, euint64 total) private {
        _totalPaid[companyId] = total;
        _shareTotal(companyId, total);
    }

    function _shareTotal(uint256 companyId, euint64 total) private {
        FHE.allowThis(total);
        FHE.allow(total, _companies[companyId].owner);
        address auditor = _companies[companyId].auditor;
        if (auditor != address(0)) FHE.allow(total, auditor);
    }
}
