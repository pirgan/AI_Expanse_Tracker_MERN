// Modal component for delete confirmation
// Replaces browser's default confirm dialog with custom styled modal
const DeleteModal = ({ isOpen, onClose, onConfirm, transaction }) => {
  // Don't render if modal is closed
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* Stop propagation to prevent closing when clicking inside modal */}
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3>Delete Expense</h3>
        <p>
          Are you sure you want to delete this expense?
          <br />
          <strong>
            {transaction?.date 
              ? new Date(transaction.date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
              : transaction?.createdAt 
                ? new Date(transaction.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
                : 'N/A'} - {transaction?.description} ({transaction?.amount?.toFixed(2)} MKD) - {transaction?.category}
          </strong>
        </p>
        <p className="modal-warning">This action cannot be undone.</p>
        <div className="modal-actions">
          <button onClick={onClose} className="modal-cancel-btn">
            Cancel
          </button>
          <button onClick={onConfirm} className="modal-confirm-btn">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteModal;

