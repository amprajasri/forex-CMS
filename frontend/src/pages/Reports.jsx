import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Table,
  Badge,
  Alert,
  Spinner,
  Modal
} from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import {
  getReports,
  generateReport,
  downloadReport
} from '../store/slices/reportSlice';
import {
  FaFileAlt,
  FaDownload,
  FaPlus,
  FaFilePdf,
  FaFileCsv,
  FaCalendarAlt
} from 'react-icons/fa';

const Reports = () => {
  const dispatch = useDispatch();
  const { reports, isLoading, error } = useSelector((state) => state.reports);
  const { user } = useSelector((state) => state.auth);

  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateForm, setGenerateForm] = useState({
    type: 'TRANSACTION_SUMMARY',
    format: 'PDF',
    startDate: '',
    endDate: '',
    currency: ''
  });

  useEffect(() => {
    if (user?.id) {
      dispatch(getReports());
    }
  }, [dispatch, user]);

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    
    const result = await dispatch(generateReport(generateForm));
    
    if (result.meta.requestStatus === 'fulfilled') {
      setShowGenerateModal(false);
      setGenerateForm({
        type: 'TRANSACTION_SUMMARY',
        format: 'PDF',
        startDate: '',
        endDate: '',
        currency: ''
      });
    }
  };

  const handleDownloadReport = async (reportId, filename) => {
    await dispatch(downloadReport({ reportId, filename }));
  };

  const getReportTypeLabel = (type) => {
    const types = {
      'TRANSACTION_SUMMARY': 'Transaction Summary',
      'BALANCE_STATEMENT': 'Balance Statement',
      'CARD_USAGE': 'Card Usage Report',
      'EXCHANGE_RATE': 'Exchange Rate History',
      'RECONCILIATION': 'Reconciliation Report'
    };
    return types[type] || type;
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'COMPLETED': { variant: 'success', text: 'Completed' },
      'PROCESSING': { variant: 'warning', text: 'Processing' },
      'FAILED': { variant: 'danger', text: 'Failed' },
      'PENDING': { variant: 'secondary', text: 'Pending' }
    };

    const config = statusConfig[status] || { variant: 'secondary', text: status };
    return <Badge bg={config.variant}>{config.text}</Badge>;
  };

  const getFormatIcon = (format) => {
    return format === 'PDF' ? (
      <FaFilePdf className="text-danger" />
    ) : (
      <FaFileCsv className="text-success" />
    );
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (isLoading && reports.length === 0) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </Container>
    );
  }

  return (
    <Container>
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center">
            <h2>
              <FaFileAlt className="me-2" />
              Reports & Downloads
            </h2>
            <Button 
              variant="primary" 
              onClick={() => setShowGenerateModal(true)}
            >
              <FaPlus className="me-2" />
              Generate Report
            </Button>
          </div>
        </Col>
      </Row>

      {error && (
        <Row className="mb-3">
          <Col>
            <Alert variant="danger">{error}</Alert>
          </Col>
        </Row>
      )}

      <Row>
        <Col>
          {reports.length === 0 ? (
            <Card className="text-center py-5">
              <Card.Body>
                <FaFileAlt size={64} className="text-muted mb-3" />
                <h4>No Reports Found</h4>
                <p className="text-muted">Generate your first report to get started.</p>
                <Button 
                  variant="primary" 
                  onClick={() => setShowGenerateModal(true)}
                >
                  <FaPlus className="me-2" />
                  Generate Your First Report
                </Button>
              </Card.Body>
            </Card>
          ) : (
            <Card>
              <Card.Header>
                <h5 className="mb-0">Your Reports</h5>
              </Card.Header>
              <Card.Body className="p-0">
                <Table responsive hover className="mb-0">
                  <thead>
                    <tr>
                      <th>Report Type</th>
                      <th>Period</th>
                      <th>Format</th>
                      <th>Status</th>
                      <th>Size</th>
                      <th>Generated</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report) => (
                      <tr key={report.id}>
                        <td>
                          <div className="d-flex align-items-center">
                            <FaFileAlt className="me-2 text-muted" />
                            {getReportTypeLabel(report.type)}
                          </div>
                        </td>
                        <td>
                          <small>
                            {report.startDate && report.endDate ? (
                              <>
                                {new Date(report.startDate).toLocaleDateString()} - {' '}
                                {new Date(report.endDate).toLocaleDateString()}
                              </>
                            ) : (
                              'All time'
                            )}
                          </small>
                        </td>
                        <td>
                          <div className="d-flex align-items-center">
                            {getFormatIcon(report.format)}
                            <span className="ms-2">{report.format}</span>
                          </div>
                        </td>
                        <td>{getStatusBadge(report.status)}</td>
                        <td>
                          {report.fileSize ? formatFileSize(report.fileSize) : '-'}
                        </td>
                        <td>
                          <small>{new Date(report.createdAt).toLocaleString()}</small>
                        </td>
                        <td>
                          {report.status === 'COMPLETED' && report.filePath ? (
                            <Button
                              variant="outline-primary"
                              size="sm"
                              onClick={() => handleDownloadReport(report.id, report.filename)}
                            >
                              <FaDownload className="me-1" />
                              Download
                            </Button>
                          ) : report.status === 'PROCESSING' ? (
                            <Spinner size="sm" />
                          ) : report.status === 'FAILED' ? (
                            <span className="text-danger small">Failed</span>
                          ) : (
                            <span className="text-muted small">Pending</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          )}
        </Col>
      </Row>

      {/* Generate Report Modal */}
      <Modal show={showGenerateModal} onHide={() => setShowGenerateModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Generate New Report</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleGenerateReport}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Report Type</Form.Label>
              <Form.Select
                value={generateForm.type}
                onChange={(e) => setGenerateForm({...generateForm, type: e.target.value})}
                required
              >
                <option value="TRANSACTION_SUMMARY">Transaction Summary</option>
                <option value="BALANCE_STATEMENT">Balance Statement</option>
                <option value="CARD_USAGE">Card Usage Report</option>
                <option value="EXCHANGE_RATE">Exchange Rate History</option>
                <option value="RECONCILIATION">Reconciliation Report</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Format</Form.Label>
              <Form.Select
                value={generateForm.format}
                onChange={(e) => setGenerateForm({...generateForm, format: e.target.value})}
                required
              >
                <option value="PDF">PDF</option>
                <option value="CSV">CSV</option>
              </Form.Select>
            </Form.Group>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    <FaCalendarAlt className="me-2" />
                    Start Date
                  </Form.Label>
                  <Form.Control
                    type="date"
                    value={generateForm.startDate}
                    onChange={(e) => setGenerateForm({...generateForm, startDate: e.target.value})}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    <FaCalendarAlt className="me-2" />
                    End Date
                  </Form.Label>
                  <Form.Control
                    type="date"
                    value={generateForm.endDate}
                    onChange={(e) => setGenerateForm({...generateForm, endDate: e.target.value})}
                  />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Currency Filter (Optional)</Form.Label>
              <Form.Select
                value={generateForm.currency}
                onChange={(e) => setGenerateForm({...generateForm, currency: e.target.value})}
              >
                <option value="">All Currencies</option>
                <option value="USD">USD - US Dollar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
                <option value="JPY">JPY - Japanese Yen</option>
                <option value="CAD">CAD - Canadian Dollar</option>
                <option value="AUD">AUD - Australian Dollar</option>
                <option value="CHF">CHF - Swiss Franc</option>
                <option value="SGD">SGD - Singapore Dollar</option>
              </Form.Select>
            </Form.Group>

            <Form.Text className="text-muted">
              Leave dates empty to include all historical data.
            </Form.Text>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowGenerateModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Generating...
                </>
              ) : (
                'Generate Report'
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default Reports;
