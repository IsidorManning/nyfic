"use client";
import ResourceItem from './ResourceItem';

const TopicResources = ({ resources, onDelete }) => (
  <div>
    <h4 className="text-white font-medium mb-2">Learning Resources</h4>
    {resources?.length > 0 ? (
      <div className="space-y-2">
        {resources.map((resource) => (
          <ResourceItem key={resource.id} resource={resource} onDelete={onDelete} />
        ))}
      </div>
    ) : (
      <p className="text-white/60 text-sm">No resources added yet</p>
    )}
  </div>
);

export default TopicResources;