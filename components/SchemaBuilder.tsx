'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Plus, Trash2, GripVertical, ChevronDown, ChevronUp, Code } from 'lucide-react';
import { Switch } from '@/components/ui/switch';

interface Field {
  key: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

interface Section {
  title: string;
  fields: Field[];
}

interface SchemaBuilderProps {
  value: string; // JSON string
  onChange: (value: string) => void;
}

export function SchemaBuilder({ value, onChange }: SchemaBuilderProps) {
  const [sections, setSections] = useState<Section[]>(() => {
    try {
      const parsed = JSON.parse(value);
      return parsed.sections || [];
    } catch {
      return [];
    }
  });
  const [showJson, setShowJson] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([0]));

  const updateSchema = (newSections: Section[]) => {
    setSections(newSections);
    onChange(JSON.stringify({ sections: newSections }, null, 2));
  };

  const addSection = () => {
    const newSections = [
      ...sections,
      {
        title: `Section ${sections.length + 1}`,
        fields: [],
      },
    ];
    updateSchema(newSections);
    setExpandedSections(new Set([...expandedSections, sections.length]));
  };

  const removeSection = (index: number) => {
    const newSections = sections.filter((_, i) => i !== index);
    updateSchema(newSections);
  };

  const updateSection = (index: number, updates: Partial<Section>) => {
    const newSections = [...sections];
    newSections[index] = { ...newSections[index], ...updates };
    updateSchema(newSections);
  };

  const addField = (sectionIndex: number) => {
    const newSections = [...sections];
    newSections[sectionIndex].fields.push({
      key: '',
      label: '',
      type: 'text',
      required: false,
    });
    updateSchema(newSections);
  };

  const removeField = (sectionIndex: number, fieldIndex: number) => {
    const newSections = [...sections];
    newSections[sectionIndex].fields = newSections[sectionIndex].fields.filter(
      (_, i) => i !== fieldIndex
    );
    updateSchema(newSections);
  };

  const updateField = (sectionIndex: number, fieldIndex: number, updates: Partial<Field>) => {
    const newSections = [...sections];
    newSections[sectionIndex].fields[fieldIndex] = {
      ...newSections[sectionIndex].fields[fieldIndex],
      ...updates,
    };
    updateSchema(newSections);
  };

  const toggleSection = (index: number) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedSections(newExpanded);
  };

  const fieldTypes = [
    { value: 'text', label: 'Text (Single Line)' },
    { value: 'textarea', label: 'Text Area (Multi Line)' },
    { value: 'number', label: 'Number' },
    { value: 'date', label: 'Date' },
    { value: 'select', label: 'Dropdown (Select)' },
  ];

  if (showJson) {
    return (
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <Label>Generated JSON Schema</Label>
          <Button variant="outline" size="sm" onClick={() => setShowJson(false)}>
            <Code className="h-4 w-4 mr-2" />
            Back to Visual Editor
          </Button>
        </div>
        <Textarea
          value={value}
          readOnly
          rows={20}
          className="font-mono text-sm"
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <Label className="text-base">Schema Builder</Label>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowJson(true)}>
            <Code className="h-4 w-4 mr-2" />
            View JSON
          </Button>
          <Button variant="outline" size="sm" onClick={addSection}>
            <Plus className="h-4 w-4 mr-2" />
            Add Section
          </Button>
        </div>
      </div>

      {sections.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <p className="mb-4">No sections yet. Add your first section to get started.</p>
            <Button onClick={addSection}>
              <Plus className="h-4 w-4 mr-2" />
              Add Section
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sections.map((section, sectionIndex) => {
            const isExpanded = expandedSections.has(sectionIndex);
            return (
              <Card key={sectionIndex}>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <Input
                        value={section.title}
                        onChange={(e) =>
                          updateSection(sectionIndex, { title: e.target.value })
                        }
                        placeholder="Section Title"
                        className="font-semibold"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleSection(sectionIndex)}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSection(sectionIndex)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>

                {isExpanded && (
                  <CardContent className="space-y-4">
                    {section.fields.length === 0 ? (
                      <div className="text-center py-4 text-muted-foreground text-sm">
                        No fields in this section.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {section.fields.map((field, fieldIndex) => (
                          <div
                            key={fieldIndex}
                            className="border border-border rounded-md p-4 space-y-3"
                          >
                            <div className="flex justify-between items-start">
                              <Label className="text-sm font-medium">
                                Field {fieldIndex + 1}
                              </Label>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeField(sectionIndex, fieldIndex)}
                              >
                                <Trash2 className="h-3 w-3 text-destructive" />
                              </Button>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <Label className="text-xs">Field Key *</Label>
                                <Input
                                  value={field.key}
                                  onChange={(e) =>
                                    updateField(sectionIndex, fieldIndex, {
                                      key: e.target.value,
                                    })
                                  }
                                  placeholder="e.g., fund_size"
                                  className="text-sm"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-xs">Label *</Label>
                                <Input
                                  value={field.label}
                                  onChange={(e) =>
                                    updateField(sectionIndex, fieldIndex, {
                                      label: e.target.value,
                                    })
                                  }
                                  placeholder="e.g., Fund Size"
                                  className="text-sm"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <Label className="text-xs">Field Type *</Label>
                                <Select
                                  value={field.type}
                                  onChange={(e) =>
                                    updateField(sectionIndex, fieldIndex, { type: e.target.value })
                                  }
                                  className="text-sm"
                                >
                                  {fieldTypes.map((type) => (
                                    <option key={type.value} value={type.value}>
                                      {type.label}
                                    </option>
                                  ))}
                                </Select>
                              </div>
                              <div className="space-y-1">
                                <Label className="text-xs">Required</Label>
                                <div className="flex items-center h-10 px-3 border border-input rounded-md">
                                  <Switch
                                    checked={field.required}
                                    onCheckedChange={(checked) =>
                                      updateField(sectionIndex, fieldIndex, {
                                        required: checked,
                                      })
                                    }
                                  />
                                  <span className="ml-2 text-sm">
                                    {field.required ? 'Yes' : 'No'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <Label className="text-xs">Placeholder</Label>
                              <Input
                                value={field.placeholder || ''}
                                onChange={(e) =>
                                  updateField(sectionIndex, fieldIndex, {
                                    placeholder: e.target.value,
                                  })
                                }
                                placeholder="Optional placeholder text"
                                className="text-sm"
                              />
                            </div>

                            {field.type === 'select' && (
                              <div className="space-y-1">
                                <Label className="text-xs">
                                  Options (comma-separated)
                                </Label>
                                <Input
                                  value={field.options?.join(', ') || ''}
                                  onChange={(e) =>
                                    updateField(sectionIndex, fieldIndex, {
                                      options: e.target.value
                                        .split(',')
                                        .map((o) => o.trim())
                                        .filter((o) => o),
                                    })
                                  }
                                  placeholder="e.g., Option 1, Option 2, Option 3"
                                  className="text-sm"
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addField(sectionIndex)}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Field
                    </Button>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
