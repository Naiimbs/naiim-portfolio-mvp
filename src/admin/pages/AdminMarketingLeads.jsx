import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { getMarketingLeads, updateMarketingLead, exportToCSV } from '../../services/marketing';

const LEAD_STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'proposal', label: 'Proposal' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
  { value: 'archived', label: 'Archived' },
];

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const SOURCE_LABELS = {
  contact_form: 'Contact form',
  resource_download: 'Resource download',
  cv_download: 'CV download',
  cms_form: 'CMS form',
};

const FORM_TYPE_OPTIONS = [
  { value: 'training_interest', label: 'Training interest' },
  { value: 'contact', label: 'Contact' },
  { value: 'resource_download', label: 'Resource download' },
  { value: 'cv_download', label: 'CV download' },
  { value: 'newsletter', label: 'Newsletter' },
  { value: 'registration', label: 'Registration' },
];

function formatDate(value, withTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, withTime
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { dateStyle: 'medium' }).format(date);
}

function statusLabel(value) {
  return LEAD_STATUSES.find((item) => item.value === (value || 'new'))?.label || value || 'New';
}

function sourceLabel(value) {
  return SOURCE_LABELS[value] || value || '—';
}

function formTypeLabel(lead) {
  const variant = lead.metadata?.form_variant || '';
  const formId = lead.form_id || lead.metadata?.form_id || '';
  const source = lead.source || '';
  const key = `${variant} ${formId} ${source}`.toLowerCase();

  if (variant === 'training_interest' || key.includes('training')) return 'Training interest';
  if (source === 'contact_form' || key.includes('contact')) return 'Contact';
  if (source === 'resource_download' || variant === 'resource_download' || key.includes('resource')) return 'Resource download';
  if (source === 'cv_download' || key.includes('cv')) return 'CV download';
  if (variant === 'newsletter' || key.includes('newsletter')) return 'Newsletter';
  if (variant === 'registration' || key.includes('registration')) return 'Registration';
  if (formId || lead.metadata?.form_title) return lead.metadata?.form_title || 'CMS form';
  return sourceLabel(source);
}

function metadataList(lead, field) {
  const value = lead.metadata?.fields?.[field];
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string').join(', ') : '';
}

function metadataFieldEntries(lead) {
  const fields = lead.metadata?.fields;
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return [];
  return Object.entries(fields).filter(([, value]) => value !== '' && value !== null && value !== undefined);
}

function metadataValueLabel(value) {
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export default function AdminMarketingLeads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [consentFilter, setConsentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [formTypeFilter, setFormTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedLead, setSelectedLead] = useState(null);
  const [savingField, setSavingField] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const pageSize = 15;

  const fetchLeads = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await getMarketingLeads({
        search,
        consent: consentFilter,
        status: statusFilter,
        priority: priorityFilter,
        source: sourceFilter,
        formType: formTypeFilter,
        page,
        pageSize,
      });
      setLeads(res.data || []);
      setTotalCount(res.total || 0);
    } catch (err) {
      console.error('[AdminMarketingLeads] Fetch error:', err);
      setErrorMessage('Unable to load leads. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [search, consentFilter, statusFilter, priorityFilter, sourceFilter, formTypeFilter, page]);

  useEffect(() => {
    if (!selectedLead) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setSelectedLead(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedLead]);

  const resetPage = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const handleExportCSV = () => {
    if (leads.length === 0) return;
    const exportRows = leads.map((lead) => ({
      Email: lead.email,
      Name: lead.name,
      Role: lead.role || '',
      Company: lead.company || '',
      'Project Type': lead.project_type || '',
      Message: lead.message || '',
      Tags: metadataList(lead, 'lead_tags'),
      'Training topics': metadataList(lead, 'selected_topic_labels'),
      Phone: lead.metadata?.fields?.phone || '',
      Country: lead.metadata?.fields?.country || '',
      Level: lead.metadata?.fields?.level || '',
      'Training format': lead.metadata?.fields?.format || '',
      Goal: lead.metadata?.fields?.goal || '',
      'Other topic': lead.metadata?.fields?.other_topic || '',
      Language: lead.metadata?.fields?.language || '',
      'UTM source': lead.metadata?.fields?.utm_source || '',
      'UTM medium': lead.metadata?.fields?.utm_medium || '',
      'UTM campaign': lead.metadata?.fields?.utm_campaign || '',
      Source: sourceLabel(lead.source),
      'Form type': formTypeLabel(lead),
      'Form ID': lead.form_id || lead.metadata?.form_id || '',
      Status: statusLabel(lead.lead_status),
      Priority: lead.priority || 'medium',
      'Training Contact Consent': lead.metadata?.form_variant === 'training_interest'
        ? (lead.metadata?.fields?.contact_consent === true ? 'YES' : 'NO')
        : '',
      'Marketing Updates Consent': lead.marketing_consent ? 'YES' : 'NO',
      'Consent Date': formatDate(lead.consent_at, true),
      'Resource Downloads': lead.downloads_count ?? 0,
      'First Seen': formatDate(lead.first_seen_at || lead.created_at),
      'Last Seen': formatDate(lead.last_seen_at || lead.created_at),
    }));
    exportToCSV(`marketing_leads_${new Date().toISOString().split('T')[0]}`, exportRows);
  };

  const handleFieldChange = async (field, value) => {
    if (!selectedLead || selectedLead[field] === value) return;
    setSavingField(field);
    setErrorMessage('');
    try {
      const updated = await updateMarketingLead(selectedLead.id, { [field]: value });
      setSelectedLead((current) => ({ ...current, ...updated }));
      setLeads((current) => current.map((lead) => lead.id === updated.id ? { ...lead, ...updated } : lead));
      await fetchLeads();
    } catch (err) {
      console.error('[AdminMarketingLeads] Update error:', err);
      setErrorMessage(err.message || 'Unable to update this lead.');
    } finally {
      setSavingField('');
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  return (
    <div className="admin-page p-4">
      <Helmet>
        <title>Marketing Leads — Admin CMS</title>
      </Helmet>

      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">
            <i className="bi bi-people-fill me-2 text-primary" aria-hidden="true"></i>
            Marketing Leads
          </h2>
          <p className="text-secondary small mb-0">
            Contact enquiries, resource downloads, and CV leads in one follow-up workspace.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCSV}
          disabled={leads.length === 0}
          className="btn btn-sm btn-outline-secondary rounded-pill px-3 d-flex align-items-center gap-2"
        >
          <i className="bi bi-file-earmark-spreadsheet" aria-hidden="true"></i>
          <span>Export CSV</span>
        </button>
      </div>

      {errorMessage && <div className="alert alert-danger py-2 small" role="alert">{errorMessage}</div>}

      <div className="card border rounded-3 p-3 mb-4 shadow-xs bg-white">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-6 col-xl-4">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light border-end-0">
                <i className="bi bi-search text-muted" aria-hidden="true"></i>
              </span>
              <input
                type="search"
                className="form-control border-start-0"
                aria-label="Search leads"
                placeholder="Search name, email, company, message, project type…"
                value={search}
                onChange={(event) => resetPage(setSearch, event.target.value)}
              />
            </div>
          </div>
          <div className="col-6 col-md-3 col-xl-2">
            <select className="form-select form-select-sm" aria-label="Filter by status" value={statusFilter} onChange={(event) => resetPage(setStatusFilter, event.target.value)}>
              <option value="all">All statuses</option>
              {LEAD_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-3 col-xl-2">
            <select className="form-select form-select-sm" aria-label="Filter by priority" value={priorityFilter} onChange={(event) => resetPage(setPriorityFilter, event.target.value)}>
              <option value="all">All priorities</option>
              {PRIORITIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <select className="form-select form-select-sm" aria-label="Filter by source" value={sourceFilter} onChange={(event) => resetPage(setSourceFilter, event.target.value)}>
              <option value="all">All sources</option>
              {Object.entries(SOURCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <select className="form-select form-select-sm" aria-label="Filter by form type" value={formTypeFilter} onChange={(event) => resetPage(setFormTypeFilter, event.target.value)}>
              <option value="all">All form types</option>
              {FORM_TYPE_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <select className="form-select form-select-sm" aria-label="Filter by marketing consent" value={consentFilter} onChange={(event) => resetPage(setConsentFilter, event.target.value)}>
              <option value="all">All consent</option>
              <option value="granted">Consent granted</option>
              <option value="denied">Consent denied</option>
            </select>
          </div>
          <div className="col-12 text-md-end">
            <span className="small text-muted">Total: <strong>{totalCount}</strong> leads</span>
          </div>
        </div>
      </div>

      <div className="card border rounded-3 shadow-xs bg-white overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 marketing-leads-table">
            <thead className="table-light text-secondary text-uppercase">
              <tr>
                <th className="py-3 px-3">Lead / Contact</th>
                <th className="py-3">Project type</th>
                <th className="py-3">Tags / interests</th>
                <th className="py-3">Company / Role</th>
                <th className="py-3">Source</th>
                <th className="py-3">Form type</th>
                <th className="py-3">Status</th>
                <th className="py-3">Priority</th>
                <th className="py-3 text-center">Consent</th>
                <th className="py-3 text-center">Downloads</th>
                <th className="py-3">First seen</th>
                <th className="py-3">Last active</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="12" className="text-center py-5"><span className="spinner-border spinner-border-sm text-primary me-2" role="status" /><span className="text-muted">Loading marketing leads…</span></td></tr>
              ) : leads.length === 0 ? (
                <tr><td colSpan="12" className="text-center py-5 text-muted"><i className="bi bi-inbox fs-3 d-block mb-2" aria-hidden="true"></i>No marketing leads found for these filters.</td></tr>
              ) : leads.map((lead) => (
                <tr key={lead.id}>
                  <td className="px-3">
                    <button type="button" className="marketing-lead-open" onClick={() => setSelectedLead(lead)} aria-label={`Open details for ${lead.name || lead.email}`}>
                      <span className="fw-bold text-dark">{lead.name || 'Unnamed lead'}</span>
                      <span className="text-muted small font-monospace">{lead.email}</span>
                    </button>
                  </td>
                  <td>{lead.project_type || '—'}</td>
                  <td className="small" style={{ minWidth: 150 }}>
                    <div>{metadataList(lead, 'lead_tags') || '—'}</div>
                    {metadataList(lead, 'selected_topic_labels') && <div className="text-muted mt-1">{metadataList(lead, 'selected_topic_labels')}</div>}
                  </td>
                  <td><div className="text-dark">{lead.company || '—'}</div><div className="text-muted small">{lead.role || ''}</div></td>
                  <td><span className="badge bg-light text-dark border">{sourceLabel(lead.source)}</span></td>
                  <td><span className="badge bg-primary-subtle text-primary-emphasis border border-primary-subtle">{formTypeLabel(lead)}</span></td>
                  <td><span className={`lead-status-badge status-${lead.lead_status || 'new'}`}>{statusLabel(lead.lead_status)}</span></td>
                  <td><span className={`lead-priority-badge priority-${lead.priority || 'medium'}`}>{lead.priority || 'medium'}</span></td>
                  <td className="text-center">
                    <div className={lead.marketing_consent ? 'text-success small' : 'text-muted small'}>{lead.marketing_consent ? 'Marketing allowed' : 'Marketing not allowed'}</div>
                    {lead.metadata?.form_variant === 'training_interest' && <div className="small mt-1">{lead.metadata?.fields?.contact_consent === true ? 'Training follow-up allowed' : 'No training follow-up'}</div>}
                  </td>
                  <td className="text-center font-monospace fw-bold">{lead.downloads_count ?? 0}</td>
                  <td className="text-secondary small">{formatDate(lead.first_seen_at || lead.created_at)}</td>
                  <td className="text-secondary small">{formatDate(lead.last_seen_at || lead.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="p-3 border-top d-flex align-items-center justify-content-between">
            <span className="small text-muted">Page {page} of {totalPages}</span>
            <div className="d-flex gap-1">
              <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="btn btn-sm btn-outline-secondary"><i className="bi bi-chevron-left" aria-hidden="true"></i></button>
              <button type="button" aria-label="Next page" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)} className="btn btn-sm btn-outline-secondary"><i className="bi bi-chevron-right" aria-hidden="true"></i></button>
            </div>
          </div>
        )}
      </div>

      {selectedLead && (
        <div className="admin-drawer-backdrop marketing-lead-drawer-backdrop">
          <button type="button" className="marketing-lead-drawer-scrim" aria-label="Close lead details" onClick={() => setSelectedLead(null)} />
          <aside className="admin-drawer marketing-lead-drawer" role="dialog" aria-modal="true" aria-labelledby="marketing-lead-drawer-title" tabIndex="-1">
            <div className="admin-drawer-header">
              <div>
                <div className="eyebrow small text-uppercase text-muted">Lead details</div>
                <h2 id="marketing-lead-drawer-title" className="h4 fw-bold mb-0">{selectedLead.name || 'Unnamed lead'}</h2>
              </div>
              <button type="button" className="btn btn-light rounded-circle" aria-label="Close lead details" onClick={() => setSelectedLead(null)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <div className="admin-drawer-body">
              <div className="d-flex flex-wrap gap-2 mb-4">
                <span className={`lead-status-badge status-${selectedLead.lead_status || 'new'}`}>{statusLabel(selectedLead.lead_status)}</span>
                <span className={`lead-priority-badge priority-${selectedLead.priority || 'medium'}`}>{selectedLead.priority || 'medium'} priority</span>
                <span className="badge bg-light text-dark border">{sourceLabel(selectedLead.source)}</span>
                <span className="badge bg-primary-subtle text-primary-emphasis border border-primary-subtle">{formTypeLabel(selectedLead)}</span>
              </div>

              <section className="mb-4">
                <h3 className="h6 fw-bold mb-3">Pipeline</h3>
                <div className="row g-3">
                  <div className="col-7">
                    <label className="form-label small fw-semibold" htmlFor="lead-status-select">Status</label>
                    <select id="lead-status-select" className="form-select form-select-sm" value={selectedLead.lead_status || 'new'} disabled={savingField === 'lead_status'} onChange={(event) => handleFieldChange('lead_status', event.target.value)}>
                      {LEAD_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </div>
                  <div className="col-5">
                    <label className="form-label small fw-semibold" htmlFor="lead-priority-select">Priority</label>
                    <select id="lead-priority-select" className="form-select form-select-sm" value={selectedLead.priority || 'medium'} disabled={savingField === 'priority'} onChange={(event) => handleFieldChange('priority', event.target.value)}>
                      {PRIORITIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </div>
                </div>
                {savingField && <div className="small text-muted mt-2" role="status">Saving {savingField === 'lead_status' ? 'status' : 'priority'}…</div>}
                {errorMessage && <div className="alert alert-danger py-2 small mt-3 mb-0" role="alert">{errorMessage}</div>}
              </section>

              <section className="mb-4">
                <h3 className="h6 fw-bold mb-3">Contact</h3>
                <dl className="marketing-lead-detail-list">
                  <div><dt>Email</dt><dd><a href={`mailto:${encodeURIComponent(selectedLead.email || '')}`}>{selectedLead.email || '—'}</a></dd></div>
                  <div><dt>Company</dt><dd>{selectedLead.company || '—'}</dd></div>
                  <div><dt>Role</dt><dd>{selectedLead.role || '—'}</dd></div>
                  <div><dt>Project type</dt><dd>{selectedLead.project_type || '—'}</dd></div>
                  <div><dt>Lead tags</dt><dd>{metadataList(selectedLead, 'lead_tags') || '—'}</dd></div>
                  <div><dt>Training topics</dt><dd>{metadataList(selectedLead, 'selected_topic_labels') || '—'}</dd></div>
                  <div><dt>Training follow-up</dt><dd>{selectedLead.metadata?.form_variant === 'training_interest' ? (selectedLead.metadata?.fields?.contact_consent === true ? 'Allowed' : 'Not allowed') : '—'}</dd></div>
                  <div><dt>Source</dt><dd>{sourceLabel(selectedLead.source)}</dd></div>
                  <div><dt>Form type</dt><dd>{formTypeLabel(selectedLead)}</dd></div>
                  <div><dt>Form ID</dt><dd><code>{selectedLead.form_id || selectedLead.metadata?.form_id || '—'}</code></dd></div>
                  <div><dt>Marketing consent</dt><dd>{selectedLead.marketing_consent ? 'Granted' : 'Not granted'}{selectedLead.consent_at ? ` · ${formatDate(selectedLead.consent_at, true)}` : ''}</dd></div>
                  <div><dt>First interaction</dt><dd>{formatDate(selectedLead.first_seen_at || selectedLead.created_at, true)}</dd></div>
                  <div><dt>Last interaction</dt><dd>{formatDate(selectedLead.last_seen_at || selectedLead.created_at, true)}</dd></div>
                  <div><dt>Resource downloads</dt><dd>{selectedLead.downloads_count ?? 0}</dd></div>
                </dl>
              </section>

              {metadataFieldEntries(selectedLead).length > 0 && (
                <section className="mb-4">
                  <h3 className="h6 fw-bold mb-3">Submitted form data</h3>
                  <dl className="marketing-lead-detail-list">
                    {metadataFieldEntries(selectedLead).map(([key, value]) => (
                      <div key={key}>
                        <dt>{key.replace(/_/g, ' ')}</dt>
                        <dd>{metadataValueLabel(value)}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              <section className="mb-4">
                <h3 className="h6 fw-bold mb-2">Message</h3>
                <div className="marketing-lead-message">{selectedLead.message || 'No message was submitted.'}</div>
              </section>

              <section className="mb-3">
                <h3 className="h6 fw-bold mb-2">Internal notes</h3>
                <div className="marketing-lead-notes">{selectedLead.notes || 'No notes yet.'}</div>
                <div className="small text-muted mt-3">Next action: {formatDate(selectedLead.next_action_at, true)}</div>
              </section>
            </div>
            <div className="admin-drawer-footer">
              <a className="admin-btn admin-btn-primary" href={`mailto:${encodeURIComponent(selectedLead.email || '')}`}><i className="bi bi-envelope" aria-hidden="true"></i>Open email</a>
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setSelectedLead(null)}>Close</button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
