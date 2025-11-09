// Component to display total balance
// Displays the sum of all expenses in MKD currency
const Balance = ({ balance }) => (
  <div className="balance">
    <h2>
      Balance: <span id="balance">{balance.toFixed(2)}</span> MKD
    </h2>
  </div>
)

export default Balance;
