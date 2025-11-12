'use client';

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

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

interface FieldSchema {
  sections: Section[];
}

interface DynamicFormGeneratorProps {
  schema: FieldSchema;
  values: Record<string, string>;
  onChange: (values: Record<string, string>) => void;
}

export function DynamicFormGenerator({ schema, values, onChange }: DynamicFormGeneratorProps) {
  const [formValues, setFormValues] = useState<Record<string, string>>(values);

  useEffect(() => {
    setFormValues(values);
  }, [values]);

  const handleFieldChange = (key: string, value: string) => {
    const newValues = { ...formValues, [key]: value };
    setFormValues(newValues);
    onChange(newValues);
  };

  const renderField = (field: Field) => {
    const value = formValues[field.key] || '';

    switch (field.type) {
      case 'text':
        return (
          <Input
            id={field.key}
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || ''}
            required={field.required}
          />
        );

      case 'textarea':
        return (
          <Textarea
            id={field.key}
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || ''}
            required={field.required}
            rows={4}
          />
        );

      case 'number':
        return (
          <Input
            id={field.key}
            type="number"
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || ''}
            required={field.required}
          />
        );

      case 'date':
        return (
          <Input
            id={field.key}
            type="date"
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            required={field.required}
          />
        );

      case 'select':
        return (
          <Select
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            required={field.required}
          >
            <option value="">{field.placeholder || 'Select an option'}</option>
            {field.options?.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        );

      default:
        return (
          <Input
            id={field.key}
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || ''}
            required={field.required}
          />
        );
    }
  };

  if (!schema || !schema.sections || schema.sections.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No schema defined for this detail type.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {schema.sections.map((section, sectionIndex) => (
        <Card key={sectionIndex}>
          <CardHeader>
            <CardTitle className="text-lg">{section.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {section.fields.map((field) => (
                <div
                  key={field.key}
                  className={field.type === 'textarea' ? 'md:col-span-2' : ''}
                >
                  <div className="space-y-2">
                    <Label htmlFor={field.key}>
                      {field.label}
                      {field.required && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    {renderField(field)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
