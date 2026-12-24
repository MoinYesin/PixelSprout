import React, { useState } from 'react';
import { Send } from 'lucide-react';

export function FeedbackForm({ close }) {
  const [status, setStatus] = useState('idle');

  async function submit(event) {
    event.preventDefault();
    if (status === 'sending') return;

    const data = new FormData(event.currentTarget);
    const message = data.get('message').trim();
    if (!message) {
      setStatus('empty');
      return;
    }
    data.set('message', message);
    setStatus('sending');

    try {
      const response = await fetch('/', {
        method: 'POST',
        body: new URLSearchParams(data),
      });
      if (!response.ok) throw new Error('Feedback submission failed');
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'sent') return <>
    <p role="status">Thanks for sharing your feedback.</p>
    <div className="dialog-actions"><button className="primary-button" onClick={close}>Done</button></div>
  </>;

  return <form className="feedback-form" onSubmit={submit}>
    <input type="hidden" name="form-name" value="feedback" />
    <div hidden><label>Leave this field blank <input name="bot-field" tabIndex={-1} autoComplete="off" /></label></div>
    <label className="field-label">Type
      <select name="category" defaultValue="Feature request">
        <option>Feature request</option>
        <option>Bug report</option>
        <option>General feedback</option>
      </select>
    </label>
    <label className="field-label">Message
      <textarea name="message" rows={5} maxLength={3000} required />
    </label>
    <label className="field-label">Email (optional)
      <input name="email" type="email" autoComplete="email" maxLength={254} placeholder="For a reply" />
    </label>
    {status === 'empty' && <p className="feedback-error" role="alert">Enter a message before sending.</p>}
    {status === 'error' && <p className="feedback-error" role="alert">Feedback couldn’t be sent. Your message is still here. Try again in a moment.</p>}
    <div className="dialog-actions">
      <button className="primary-button" disabled={status === 'sending'}><Send size={15} />
        {status === 'sending' ? 'Sending…' : 'Send feedback'}
      </button>
    </div>
  </form>;
}
