import { api } from '../lib/api.js';
import HostLayout from '../components/HostLayout.jsx';
import PagedList from '../components/PagedList.jsx';

export default function Links() {
  return (
    <HostLayout>
      {({ onError }) => (
        <section className="panel">
          <div className="list-head">
            <h1>My links</h1>
          </div>
          <PagedList load={api.listLinks} onError={onError} empty="You have not generated a link yet.">
            {(link) => {
              const url = `${window.location.origin}/book/${link.token}`;
              return (
                <li key={link.token}>
                  <a href={url} target="_blank" rel="noreferrer">{url}</a>
                  <span>Created {new Date(link.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
                </li>
              );
            }}
          </PagedList>
        </section>
      )}
    </HostLayout>
  );
}
